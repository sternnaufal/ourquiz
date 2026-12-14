import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { db, practiceAnswers, practiceSessions, subjects, topics } from "@/lib/db";
import {
  buildProactiveNotifications,
  computeTopicMastery,
  type AnswerMetricRow,
} from "@/lib/ourquiz/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }

  try {
    const answerRows = await db
      .select({
        topicId: practiceAnswers.topicId,
        topicName: topics.name,
        subjectId: practiceAnswers.subjectId,
        subjectName: subjects.name,
        difficulty: practiceAnswers.difficulty,
        isCorrect: practiceAnswers.isCorrect,
        wasRemedial: practiceAnswers.wasRemedial,
        timeSpentSec: practiceAnswers.timeSpentSec,
        answeredAt: practiceAnswers.answeredAt,
      })
      .from(practiceAnswers)
      .innerJoin(topics, eq(practiceAnswers.topicId, topics.id))
      .innerJoin(subjects, eq(practiceAnswers.subjectId, subjects.id))
      .where(eq(practiceAnswers.userId, user.id));

    const [firstSubject] = await db.select({ id: subjects.id }).from(subjects).limit(1);

    const metricRows: AnswerMetricRow[] = answerRows.map((r) => ({
      topicId: r.topicId,
      topicName: r.topicName,
      subjectId: r.subjectId,
      subjectName: r.subjectName,
      difficulty: r.difficulty,
      isCorrect: r.isCorrect,
      wasRemedial: r.wasRemedial,
      timeSpentSec: r.timeSpentSec,
      answeredAt: r.answeredAt,
    }));

    const topicMastery = computeTopicMastery(metricRows);
    const proactiveNotifications = buildProactiveNotifications(topicMastery, firstSubject?.id);

    const [sessionCountRow] = await db
      .select({ total: sql<number>`count(*)` })
      .from(practiceSessions)
      .where(eq(practiceSessions.userId, user.id));
    const totalSessionsCount = Number(sessionCountRow?.total ?? 0);

    const recentSessions = await db
      .select({
        id: practiceSessions.id,
        subjectId: practiceSessions.subjectId,
        subjectName: subjects.name,
        isPremium: subjects.isPremium,
        topicId: practiceSessions.topicId,
        mode: practiceSessions.mode,
        initialDifficulty: practiceSessions.initialDifficulty,
        currentDifficulty: practiceSessions.currentDifficulty,
        targetQuestions: practiceSessions.targetQuestions,
        answeredCount: practiceSessions.answeredCount,
        correctCount: practiceSessions.correctCount,
        status: practiceSessions.status,
        startedAt: practiceSessions.startedAt,
        completedAt: practiceSessions.completedAt,
      })
      .from(practiceSessions)
      .innerJoin(subjects, eq(practiceSessions.subjectId, subjects.id))
      .where(eq(practiceSessions.userId, user.id))
      .orderBy(desc(practiceSessions.startedAt))
      .limit(12);

    const totalAnswered = answerRows.length;
    const totalCorrect = answerRows.filter((r) => r.isCorrect).length;
    const overallAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const avgTimeSec =
      totalAnswered > 0
        ? Math.round(answerRows.reduce((sum, r) => sum + r.timeSpentSec, 0) / totalAnswered)
        : 0;
    const remedialCompletedCount = answerRows.filter((r) => r.wasRemedial && r.isCorrect).length;

    return NextResponse.json({
      success: true,
      data: {
        user,
        stats: {
          totalAnswered,
          totalCorrect,
          overallAccuracy,
          avgTimeSec,
          streakDays: user.streakDays,
          sessionsCount: totalSessionsCount,
          remedialCompletedCount,
        },
        proactiveNotifications,
        topicMastery,
        recentSessions,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat dashboard." }, { status: 500 });
  }
}
