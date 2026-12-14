import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

import { db, users } from "@/lib/db";
import { resolveMembership, type PremiumSource, type Tier } from "@/lib/membership";
import { getAuthSecret } from "./shared";

export const SESSION_COOKIE_NAME = "ourquiz_session";

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  /** Diturunkan dari membership (institusi/personal), bukan kolom users.plan. */
  plan: "free" | "premium";
  premiumSource: PremiumSource;
  premiumExpiresAt: string | null;
  institutionId: number | null;
  institutionName: string | null;
  institutionTier: Tier | null;
  exclusiveInstitutionIds: number[];
  targetExam: string;
  streakDays: number;
};

type UserRole = "student" | "admin" | "institution_admin";

export async function createSessionToken(user: { id: number; email: string; role: UserRole }) {
  return new SignJWT({
    sub: String(user.id),
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) return null;

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        institutionId: users.institutionId,
        premiumUntil: users.premiumUntil,
        targetExam: users.targetExam,
        streakDays: users.streakDays,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) return null;

    const membership = await resolveMembership(user);
    const { premiumUntil, ...rest } = user;
    void premiumUntil;
    return {
      ...rest,
      plan: membership.isPremium || user.role === "admin" ? "premium" : "free",
      premiumSource: membership.source,
      premiumExpiresAt: membership.premiumExpiresAt,
      institutionName: membership.institutionName,
      institutionTier: membership.institutionTier,
      exclusiveInstitutionIds: membership.exclusiveInstitutionIds,
    };
  } catch {
    return null;
  }
}
