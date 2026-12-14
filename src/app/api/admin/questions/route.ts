import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { bankQuestions, db, practiceSessions, subjects, topics, users } from "@/lib/db";
import {
  BIASA_QUESTION_LIMIT,
  checkQuestionQuota,
  getActiveContract,
  resolveMembership,
} from "@/lib/membership";

const createQuestionSchema = z.object({
  subjectId: z.number().int().positive(),
  topicId: z.number().int().positive(),
  difficulty: z.enum(["mudah", "sedang", "hots"]),
  isRemedial: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  visibility: z.enum(["public", "closed", "exclusive"]).default("public"),
  text: z.string().trim().min(10, "Teks soal minimal 10 karakter"),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(5, "Pembahasan wajib diisi"),
  conceptHint: z.string().trim().optional().default(""),
  partnerAuthor: z.string().trim().min(2).default("Mitra Pendidik OurQuiz"),
});

const forbidden = () =>
  NextResponse.json({ success: false, error: "Akses khusus Mitra Pendidik / Admin." }, { status: 403 });

function isPortalUser(user: { role: string; institutionId: number | null } | null) {
  if (!user) return false;
  return user.role === "admin" || (user.role === "institution_admin" && user.institutionId !== null);
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isPortalUser(user)) return forbidden();

  const isStaff = user.role === "admin";
  const scope = isStaff ? undefined : eq(bankQuestions.ownerInstitutionId, user.institutionId!);
  const userScope = isStaff ? undefined : eq(users.institutionId, user.institutionId!);

  const [allUsers, allSessions, allSubjects, allTopics, allQuestions] = await Promise.all([
    db.select({ id: users.id, role: users.role }).from(users).where(userScope),
    db.select({ id: practiceSessions.id, status: practiceSessions.status }).from(practiceSessions),
    db.select().from(subjects),
    db.select().from(topics),
    db
      .select({
        id: bankQuestions.id,
        subjectId: bankQuestions.subjectId,
        subjectName: subjects.name,
        topicId: bankQuestions.topicId,
        topicName: topics.name,
        difficulty: bankQuestions.difficulty,
        isRemedial: bankQuestions.isRemedial,
        isPremium: bankQuestions.isPremium,
        visibility: bankQuestions.visibility,
        ownerInstitutionId: bankQuestions.ownerInstitutionId,
        text: bankQuestions.text,
        correctOption: bankQuestions.correctOption,
        partnerAuthor: bankQuestions.partnerAuthor,
        createdAt: bankQuestions.createdAt,
      })
      .from(bankQuestions)
      .innerJoin(subjects, eq(bankQuestions.subjectId, subjects.id))
      .innerJoin(topics, eq(bankQuestions.topicId, topics.id))
      .where(scope)
      .orderBy(desc(bankQuestions.id)),
  ]);

  const premiumLearners = (
    await Promise.all(
      (
        await db
          .select({ id: users.id, institutionId: users.institutionId, premiumUntil: users.premiumUntil })
          .from(users)
          .where(and(eq(users.role, "student"), userScope))
      ).map((u) => resolveMembership(u)),
    )
  ).filter((m) => m.isPremium).length;

  const quota = user.institutionId ? await checkQuestionQuota(user.institutionId) : null;

  return NextResponse.json({
    success: true,
    data: {
      metrics: {
        totalLearners: allUsers.filter((u) => u.role === "student").length,
        premiumLearners,
        totalSessions: allSessions.length,
        totalQuestions: allQuestions.length,
        remedialQuestions: allQuestions.filter((q) => q.isRemedial).length,
      },
      quota: quota
        ? {
            tier: quota.allowed ? quota.tier : user.institutionTier,
            used: quota.allowed ? quota.used : allQuestions.length,
            limit: quota.allowed ? quota.limit : BIASA_QUESTION_LIMIT,
          }
        : null,
      subjects: allSubjects,
      topics: allTopics,
      questions: allQuestions,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isPortalUser(user)) return forbidden();

  const body = await request.json().catch(() => null);
  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Data soal tidak valid." },
      { status: 400 },
    );
  }

  let ownerInstitutionId: number | null = null;
  const values = { ...parsed.data };

  if (user.role === "institution_admin") {
    ownerInstitutionId = user.institutionId!;
    const quota = await checkQuestionQuota(ownerInstitutionId);
    if (!quota.allowed) {
      return NextResponse.json({ success: false, error: quota.reason }, { status: 403 });
    }
    // Institusi tidak boleh menandai soal "premium OurQuiz"; tutup/eksklusif hanya untuk kontrak Premium.
    values.isPremium = false;
    if (values.visibility !== "public" && quota.tier !== "premium") {
      return NextResponse.json(
        { success: false, error: "Soal tertutup/eksklusif hanya untuk kerjasama Premium." },
        { status: 403 },
      );
    }
  } else if (values.visibility !== "public") {
    return NextResponse.json(
      { success: false, error: "Soal milik OurQuiz selalu publik." },
      { status: 400 },
    );
  }

  const [created] = await db
    .insert(bankQuestions)
    .values({ ...values, ownerInstitutionId })
    .returning();
  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  visibility: z.enum(["public", "closed", "exclusive"]),
});

/** Institusi Premium: tutup / buka / jadikan eksklusif soal miliknya sendiri. */
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "institution_admin" || !user.institutionId) return forbidden();

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Data tidak valid." }, { status: 400 });
  }

  const contract = await getActiveContract(user.institutionId);
  if (contract?.tier !== "premium") {
    return NextResponse.json(
      { success: false, error: "Menutup soal hanya tersedia untuk kerjasama Premium." },
      { status: 403 },
    );
  }

  const updated = await db
    .update(bankQuestions)
    .set({ visibility: parsed.data.visibility })
    .where(and(eq(bankQuestions.id, parsed.data.id), eq(bankQuestions.ownerInstitutionId, user.institutionId)))
    .returning({ id: bankQuestions.id });
  if (updated.length === 0) {
    return NextResponse.json({ success: false, error: "Soal tidak ditemukan atau bukan milik Anda." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isPortalUser(user)) return forbidden();

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "ID soal tidak valid." }, { status: 400 });
  }

  const where =
    user.role === "admin"
      ? eq(bankQuestions.id, id)
      : and(eq(bankQuestions.id, id), eq(bankQuestions.ownerInstitutionId, user.institutionId!));
  await db.delete(bankQuestions).where(where);
  return NextResponse.json({ success: true });
}
