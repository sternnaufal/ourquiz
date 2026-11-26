import { and, eq } from "drizzle-orm";

import { bankQuestions, db, practiceAnswers, topics } from "@/lib/db";
import type { Difficulty } from "@/lib/db/schema";

export type NextQuestionPayload = {
  id: number;
  topicId: number;
  topicName: string;
  difficulty: Difficulty;
  isRemedial: boolean;
  isPremium: boolean;
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  partnerAuthor: string;
};

/**
 * Selects the next question dynamically based on the learner's real-time
 * AdaptiveState (currentDifficulty & inRemedialMode), avoiding repeats within the session.
 */
export async function pickNextAdaptiveQuestion(params: {
  sessionId: string;
  subjectId: number;
  topicId: number | null;
  currentDifficulty: Difficulty;
  inRemedialMode: boolean;
  remedialTopicId: number | null;
  allowPremium: boolean;
}): Promise<NextQuestionPayload | null> {
  const answeredRows = await db
    .select({ questionId: practiceAnswers.questionId })
    .from(practiceAnswers)
    .where(eq(practiceAnswers.sessionId, params.sessionId));

  const seenIds = new Set(answeredRows.map((r) => r.questionId));

  const allSubjectQuestions = await db
    .select({
      id: bankQuestions.id,
      topicId: bankQuestions.topicId,
      topicName: topics.name,
      difficulty: bankQuestions.difficulty,
      isRemedial: bankQuestions.isRemedial,
      isPremium: bankQuestions.isPremium,
      text: bankQuestions.text,
      optionA: bankQuestions.optionA,
      optionB: bankQuestions.optionB,
      optionC: bankQuestions.optionC,
      optionD: bankQuestions.optionD,
      partnerAuthor: bankQuestions.partnerAuthor,
    })
    .from(bankQuestions)
    .innerJoin(topics, eq(bankQuestions.topicId, topics.id))
    .where(
      params.topicId
        ? and(eq(bankQuestions.subjectId, params.subjectId), eq(bankQuestions.topicId, params.topicId))
        : eq(bankQuestions.subjectId, params.subjectId),
    );

  const eligible = allSubjectQuestions.filter((q) => params.allowPremium || !q.isPremium);
  if (eligible.length === 0) return null;

  const unseen = eligible.filter((q) => !seenIds.has(q.id));
  const pool = unseen.length > 0 ? unseen : eligible;

  // Priority 1: If in Remedial Mode, prefer remedial/scaffolding questions on the remedial topic
  if (params.inRemedialMode && params.remedialTopicId) {
    const remedialExact = pool.find(
      (q) => q.topicId === params.remedialTopicId && q.isRemedial,
    );
    if (remedialExact) return remedialExact;

    const easySameTopic = pool.find(
      (q) => q.topicId === params.remedialTopicId && q.difficulty === "mudah",
    );
    if (easySameTopic) return easySameTopic;

    const anyRemedial = pool.find((q) => q.isRemedial);
    if (anyRemedial) return anyRemedial;
  }

  // Priority 2: Match current adaptive difficulty (prefer non-remedial first in normal mode)
  const diffNonRemedial = pool.find(
    (q) => q.difficulty === params.currentDifficulty && !q.isRemedial,
  );
  if (diffNonRemedial) return diffNonRemedial;

  const diffAny = pool.find((q) => q.difficulty === params.currentDifficulty);
  if (diffAny) return diffAny;

  // Priority 3: Nearest difficulty fallback
  const order: Difficulty[] =
    params.currentDifficulty === "hots"
      ? ["hots", "sedang", "mudah"]
      : params.currentDifficulty === "sedang"
        ? ["sedang", "mudah", "hots"]
        : ["mudah", "sedang", "hots"];

  for (const level of order) {
    const candidate = pool.find((q) => q.difficulty === level);
    if (candidate) return candidate;
  }

  return pool[0] ?? null;
}
