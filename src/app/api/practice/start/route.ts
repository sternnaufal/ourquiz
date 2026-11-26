import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { db, practiceSessions, subjects } from "@/lib/db";

const startSchema = z.object({
  subjectId: z.number().int().positive(),
  topicId: z.number().int().positive().nullable().optional(),
  difficulty: z.enum(["mudah", "sedang", "hots"]).default("mudah"),
  targetQuestions: z.number().int().min(3).max(25).default(8),
  mode: z.enum(["adaptive", "remedial_focus", "custom"]).default("adaptive"),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Silakan masuk untuk memulai latihan." }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? "Parameter latihan tidak valid." },
        { status: 400 },
      );
    }

    const [subject] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.id, parsed.data.subjectId))
      .limit(1);

    if (!subject) {
      return NextResponse.json({ success: false, error: "Mata pelajaran tidak ditemukan." }, { status: 404 });
    }

    if (subject.isPremium && user.plan !== "premium" && user.role !== "admin") {
      return NextResponse.json(
        {
          success: false,
          error: "Paket soal eksklusif ini khusus anggota Premium. Aktifkan uji coba Premium di halaman Membership!",
        },
        { status: 403 },
      );
    }

    const sessionId = `oq-${nanoid(10)}`;
    const isRemedialMode = parsed.data.mode === "remedial_focus";

    await db.insert(practiceSessions).values({
      id: sessionId,
      userId: user.id,
      subjectId: parsed.data.subjectId,
      topicId: parsed.data.topicId ?? null,
      mode: parsed.data.mode,
      initialDifficulty: parsed.data.difficulty,
      currentDifficulty: parsed.data.difficulty,
      inRemedialMode: isRemedialMode,
      remedialTopicId: isRemedialMode ? (parsed.data.topicId ?? null) : null,
      returnDifficulty: isRemedialMode ? parsed.data.difficulty : null,
      targetQuestions: parsed.data.targetQuestions,
      answeredCount: 0,
      correctCount: 0,
      status: "in_progress",
      startedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      data: { sessionId },
    });
  } catch (error) {
    console.error("Start practice error:", error);
    return NextResponse.json({ success: false, error: "Gagal memulai sesi latihan." }, { status: 500 });
  }
}
