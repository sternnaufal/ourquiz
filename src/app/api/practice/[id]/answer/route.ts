import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { bankQuestions, db, practiceAnswers, practiceSessions } from "@/lib/db";
import { evaluateAdaptiveStep, type AdaptiveState } from "@/lib/ourquiz/adaptive";
import { canViewQuestion } from "@/lib/membership";
import { pickNextAdaptiveQuestion, viewerFromUser } from "@/lib/ourquiz/session-engine";

const answerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedOption: z.enum(["A", "B", "C", "D"]),
  timeSpentSec: z.number().int().min(1).max(1800).default(20),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json().catch(() => null);
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Jawaban tidak valid." }, { status: 400 });
    }

    const [session] = await db
      .select()
      .from(practiceSessions)
      .where(and(eq(practiceSessions.id, id), eq(practiceSessions.userId, user.id)))
      .limit(1);

    if (!session) {
      return NextResponse.json({ success: false, error: "Sesi tidak ditemukan." }, { status: 404 });
    }

    if (session.status === "completed") {
      return NextResponse.json({ success: false, error: "Sesi latihan ini sudah selesai." }, { status: 409 });
    }

    const [question] = await db
      .select()
      .from(bankQuestions)
      .where(eq(bankQuestions.id, parsed.data.questionId))
      .limit(1);

    if (!question || !canViewQuestion(question, viewerFromUser(user))) {
      return NextResponse.json({ success: false, error: "Soal tidak ditemukan." }, { status: 404 });
    }

    const isCorrect = question.correctOption === parsed.data.selectedOption;

    const currentState: AdaptiveState = {
      currentDifficulty: session.currentDifficulty,
      inRemedialMode: session.inRemedialMode,
      remedialTopicId: session.remedialTopicId,
      remedialStreak: session.remedialStreak,
      returnDifficulty: session.returnDifficulty,
      consecutiveWrongOnTopic: session.consecutiveWrongOnTopic,
      lastWrongTopicId: session.lastWrongTopicId,
      levelWindowAnswered: session.levelWindowAnswered,
      levelWindowCorrect: session.levelWindowCorrect,
    };

    const { nextState, transition } = evaluateAdaptiveStep(currentState, {
      isCorrect,
      topicId: question.topicId,
    });

    const newAnsweredCount = session.answeredCount + 1;
    const newCorrectCount = session.correctCount + (isCorrect ? 1 : 0);
    const isCompleted = newAnsweredCount >= session.targetQuestions;
    const nowIso = new Date().toISOString();

    await db.insert(practiceAnswers).values({
      sessionId: session.id,
      userId: user.id,
      questionId: question.id,
      subjectId: question.subjectId,
      topicId: question.topicId,
      difficulty: question.difficulty,
      wasRemedial: session.inRemedialMode || question.isRemedial,
      selectedOption: parsed.data.selectedOption,
      isCorrect,
      timeSpentSec: parsed.data.timeSpentSec,
      transitionType: transition.type,
      transitionMessage: "message" in transition ? transition.message : null,
      answeredAt: nowIso,
    });

    await db
      .update(practiceSessions)
      .set({
        currentDifficulty: nextState.currentDifficulty,
        inRemedialMode: nextState.inRemedialMode,
        remedialTopicId: nextState.remedialTopicId,
        remedialStreak: nextState.remedialStreak,
        returnDifficulty: nextState.returnDifficulty,
        consecutiveWrongOnTopic: nextState.consecutiveWrongOnTopic,
        lastWrongTopicId: nextState.lastWrongTopicId,
        levelWindowAnswered: nextState.levelWindowAnswered,
        levelWindowCorrect: nextState.levelWindowCorrect,
        answeredCount: newAnsweredCount,
        correctCount: newCorrectCount,
        status: isCompleted ? "completed" : "in_progress",
        completedAt: isCompleted ? nowIso : null,
      })
      .where(eq(practiceSessions.id, session.id));

    const nextQuestion = isCompleted
      ? null
      : await pickNextAdaptiveQuestion({
          sessionId: session.id,
          subjectId: session.subjectId,
          topicId: session.topicId,
          currentDifficulty: nextState.currentDifficulty,
          inRemedialMode: nextState.inRemedialMode,
          remedialTopicId: nextState.remedialTopicId,
          allowPremium: user.plan === "premium" || user.role === "admin",
          viewer: viewerFromUser(user),
        });

    return NextResponse.json({
      success: true,
      data: {
        isCorrect,
        correctOption: question.correctOption,
        explanation: question.explanation,
        conceptHint: question.conceptHint,
        partnerAuthor: question.partnerAuthor,
        transition,
        adaptiveState: nextState,
        answeredCount: newAnsweredCount,
        correctCount: newCorrectCount,
        targetQuestions: session.targetQuestions,
        isCompleted,
        nextQuestion,
      },
    });
  } catch (error) {
    console.error("Submit answer error:", error);
    return NextResponse.json({ success: false, error: "Gagal memproses jawaban." }, { status: 500 });
  }
}
