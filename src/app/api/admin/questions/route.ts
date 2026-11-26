import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { bankQuestions, db, practiceSessions, subjects, topics, users } from "@/lib/db";

const createQuestionSchema = z.object({
  subjectId: z.number().int().positive(),
  topicId: z.number().int().positive(),
  difficulty: z.enum(["mudah", "sedang", "hots"]),
  isRemedial: z.boolean().default(false),
  isPremium: z.boolean().default(false),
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

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Akses khusus Mitra Pendidik / Admin." }, { status: 403 });
  }

  const [allUsers, allSessions, allSubjects, allTopics, allQuestions] = await Promise.all([
    db.select({ id: users.id, plan: users.plan, role: users.role }).from(users),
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
        text: bankQuestions.text,
        correctOption: bankQuestions.correctOption,
        partnerAuthor: bankQuestions.partnerAuthor,
        createdAt: bankQuestions.createdAt,
      })
      .from(bankQuestions)
      .innerJoin(subjects, eq(bankQuestions.subjectId, subjects.id))
      .innerJoin(topics, eq(bankQuestions.topicId, topics.id))
      .orderBy(desc(bankQuestions.id)),
  ]);

  return NextResponse.json({
    success: true,
    data: {
      metrics: {
        totalLearners: allUsers.filter((u) => u.role === "student").length,
        premiumLearners: allUsers.filter((u) => u.role === "student" && u.plan === "premium").length,
        totalSessions: allSessions.length,
        totalQuestions: allQuestions.length,
        remedialQuestions: allQuestions.filter((q) => q.isRemedial).length,
      },
      subjects: allSubjects,
      topics: allTopics,
      questions: allQuestions,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Akses khusus Mitra Pendidik / Admin." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Data soal tidak valid." },
      { status: 400 },
    );
  }

  const [created] = await db.insert(bankQuestions).values(parsed.data).returning();
  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Akses khusus Mitra Pendidik / Admin." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ success: false, error: "ID soal tidak valid." }, { status: 400 });
  }

  await db.delete(bankQuestions).where(eq(bankQuestions.id, id));
  return NextResponse.json({ success: true });
}
