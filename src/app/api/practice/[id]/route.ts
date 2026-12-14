import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { bankQuestions, db, practiceAnswers, practiceSessions, subjects, topics } from "@/lib/db";
import { pickNextAdaptiveQuestion, viewerFromUser } from "@/lib/ourquiz/session-engine";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const [sessionRow] = await db
      .select({
        session: practiceSessions,
        subjectName: subjects.name,
        subjectCategory: subjects.category,
        partnerName: subjects.partnerName,
      })
      .from(practiceSessions)
      .innerJoin(subjects, eq(practiceSessions.subjectId, subjects.id))
      .where(and(eq(practiceSessions.id, id), eq(practiceSessions.userId, user.id)))
      .limit(1);

    if (!sessionRow) {
      return NextResponse.json({ success: false, error: "Sesi latihan tidak ditemukan." }, { status: 404 });
    }

    const { session } = sessionRow;
    let topicName: string | null = null;
    if (session.topicId) {
      const [t] = await db.select({ name: topics.name }).from(topics).where(eq(topics.id, session.topicId)).limit(1);
      topicName = t?.name ?? null;
    }

    const history = await db
      .select({
        id: practiceAnswers.id,
        questionId: practiceAnswers.questionId,
        topicName: topics.name,
        difficulty: practiceAnswers.difficulty,
        wasRemedial: practiceAnswers.wasRemedial,
        selectedOption: practiceAnswers.selectedOption,
        correctOption: bankQuestions.correctOption,
        isCorrect: practiceAnswers.isCorrect,
        timeSpentSec: practiceAnswers.timeSpentSec,
        transitionType: practiceAnswers.transitionType,
        transitionMessage: practiceAnswers.transitionMessage,
        questionText: bankQuestions.text,
        explanation: bankQuestions.explanation,
        conceptHint: bankQuestions.conceptHint,
      })
      .from(practiceAnswers)
      .innerJoin(bankQuestions, eq(practiceAnswers.questionId, bankQuestions.id))
      .innerJoin(topics, eq(practiceAnswers.topicId, topics.id))
      .where(eq(practiceAnswers.sessionId, session.id))
      .orderBy(asc(practiceAnswers.id));

    const nextQuestion =
      session.status === "in_progress"
        ? await pickNextAdaptiveQuestion({
            sessionId: session.id,
            subjectId: session.subjectId,
            topicId: session.topicId,
            currentDifficulty: session.currentDifficulty,
            inRemedialMode: session.inRemedialMode,
            remedialTopicId: session.remedialTopicId,
            allowPremium: user.plan === "premium" || user.role === "admin",
            viewer: viewerFromUser(user),
          })
        : null;

    return NextResponse.json({
      success: true,
      data: {
        session: {
          ...session,
          subjectName: sessionRow.subjectName,
          subjectCategory: sessionRow.subjectCategory,
          partnerName: sessionRow.partnerName,
          topicName,
        },
        nextQuestion,
        history,
      },
    });
  } catch (error) {
    console.error("Load practice session error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat sesi latihan." }, { status: 500 });
  }
}
