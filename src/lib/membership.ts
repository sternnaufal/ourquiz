import { and, desc, eq, sql } from "drizzle-orm";

import { bankQuestions, contracts, db, exclusiveAccess, institutions } from "@/lib/db";

/** Batas soal untuk kontrak Biasa. Premium = tidak terbatas. */
export const BIASA_QUESTION_LIMIT = 1000;

export type Tier = "biasa" | "premium";

/**
 * Sumber status premium user:
 *  - "institution" : otomatis, karena institusinya punya kontrak Premium aktif
 *  - "personal"    : premium personal via OTP (boleh tanpa institusi)
 *  - "none"        : biasa
 */
export type PremiumSource = "institution" | "personal" | "none";

export type Membership = {
  isPremium: boolean;
  source: PremiumSource;
  /** Tier kontrak aktif institusi user (null = tanpa institusi / kontrak habis). */
  institutionTier: Tier | null;
  institutionId: number | null;
  institutionName: string | null;
  /** Kapan status premium berakhir (null = mengikuti kontrak tanpa tanggal akhir / tidak premium). */
  premiumExpiresAt: string | null;
  exclusiveInstitutionIds: number[];
};

type UserForMembership = {
  id: number;
  institutionId: number | null;
  premiumUntil: string | null;
};

/** Kontrak aktif terbaru dari institusi pada waktu `now`. */
export async function getActiveContract(institutionId: number, now = new Date()) {
  const nowIso = now.toISOString();
  const rows = await db
    .select()
    .from(contracts)
    .where(and(eq(contracts.institutionId, institutionId), eq(contracts.status, "active")))
    .orderBy(desc(contracts.id));

  const active = rows.filter((c) => c.startsAt <= nowIso && (!c.endsAt || c.endsAt >= nowIso));
  if (active.length === 0) return null;
  // Jika ada beberapa kontrak aktif, tier premium menang.
  return active.find((c) => c.tier === "premium") ?? active[0];
}

export async function resolveMembership(user: UserForMembership, now = new Date()): Promise<Membership> {
  const nowIso = now.toISOString();

  let institutionTier: Tier | null = null;
  let institutionName: string | null = null;
  let contractEndsAt: string | null = null;

  if (user.institutionId) {
    const [inst] = await db
      .select({ name: institutions.name, status: institutions.status })
      .from(institutions)
      .where(eq(institutions.id, user.institutionId))
      .limit(1);
    if (inst) {
      institutionName = inst.name;
      if (inst.status === "active") {
        const contract = await getActiveContract(user.institutionId, now);
        institutionTier = contract?.tier ?? null;
        contractEndsAt = contract?.endsAt ?? null;
      }
    }
  }

  const exclusive = await db
    .select({ institutionId: exclusiveAccess.institutionId })
    .from(exclusiveAccess)
    .where(eq(exclusiveAccess.userId, user.id));

  const base = {
    institutionTier,
    institutionId: user.institutionId,
    institutionName,
    exclusiveInstitutionIds: exclusive.map((e) => e.institutionId),
  };

  // 1) Premium otomatis dari institusi
  if (institutionTier === "premium") {
    return { ...base, isPremium: true, source: "institution", premiumExpiresAt: contractEndsAt };
  }

  // 2) Premium personal (tanpa/dengan institusi)
  if (user.premiumUntil && user.premiumUntil > nowIso) {
    return { ...base, isPremium: true, source: "personal", premiumExpiresAt: user.premiumUntil };
  }

  return { ...base, isPremium: false, source: "none", premiumExpiresAt: null };
}

/** Pemeriksaan visibilitas soal untuk pembaca tertentu. */
export type Viewer = {
  isStaff: boolean; // admin Startup
  institutionId: number | null;
  exclusiveInstitutionIds: number[];
};

export function canViewQuestion(
  q: { visibility: "public" | "closed" | "exclusive"; ownerInstitutionId: number | null },
  viewer: Viewer,
) {
  if (viewer.isStaff) return true;
  if (q.visibility === "public") return true;
  if (q.ownerInstitutionId === null) return false;
  if (viewer.institutionId === q.ownerInstitutionId) return true;
  if (q.visibility === "exclusive") return viewer.exclusiveInstitutionIds.includes(q.ownerInstitutionId);
  return false;
}

/** Cek kuota pembuatan soal untuk sebuah institusi. */
export async function checkQuestionQuota(institutionId: number) {
  const contract = await getActiveContract(institutionId);
  if (!contract) {
    return { allowed: false as const, reason: "Kontrak kerjasama tidak aktif. Hubungi tim OurQuiz." };
  }

  const [row] = await db
    .select({ total: sql<number>`count(*)` })
    .from(bankQuestions)
    .where(eq(bankQuestions.ownerInstitutionId, institutionId));
  const used = Number(row?.total ?? 0);

  if (contract.tier === "premium") {
    return { allowed: true as const, tier: "premium" as Tier, used, limit: null };
  }
  if (used >= BIASA_QUESTION_LIMIT) {
    return {
      allowed: false as const,
      reason: `Kuota paket Biasa (${BIASA_QUESTION_LIMIT} soal) sudah habis. Upgrade ke kerjasama Premium untuk soal tanpa batas.`,
    };
  }
  return { allowed: true as const, tier: "biasa" as Tier, used, limit: BIASA_QUESTION_LIMIT };
}
