import { and, asc, eq } from "drizzle-orm";

import { bankQuestions, db, practiceAnswers, topics } from "@/lib/db";
import type { Difficulty } from "@/lib/db/schema";
import { canViewQuestion, type Viewer } from "@/lib/membership";

export function viewerFromUser(user: {
  role: string;
  institutionId: number | null;
  exclusiveInstitutionIds: number[];
}): Viewer {
  return {
    isStaff: user.role === "admin",
    institutionId: user.institutionId,
    exclusiveInstitutionIds: user.exclusiveInstitutionIds,
  };
}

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
 * Pure selector that picks the next question from `eligible` using adaptive priority rules.
 * Never repeats a question while unseen ones remain, and when cycling through a small bank
 * it picks from the least-seen questions while avoiding repeating the immediately previous question.
 */
export function selectQuestionFromPool(
  eligible: NextQuestionPayload[],
  seenQuestionIds: number[],
  options: {
    currentDifficulty: Difficulty;
    inRemedialMode: boolean;
    remedialTopicId: number | null;
  },
): NextQuestionPayload | null {
  if (eligible.length === 0) return null;

  const seenCounts = new Map<number, number>();
  for (const id of seenQuestionIds) {
    seenCounts.set(id, (seenCounts.get(id) ?? 0) + 1);
  }
  const lastQuestionId =
    seenQuestionIds.length > 0 ? seenQuestionIds[seenQuestionIds.length - 1] : null;

  let minSeen = Infinity;
  for (const q of eligible) {
    const count = seenCounts.get(q.id) ?? 0;
    if (count < minSeen) minSeen = count;
  }

  const leastSeen = eligible.filter((q) => (seenCounts.get(q.id) ?? 0) === minSeen);
  const withoutImmediateRepeat =
    lastQuestionId !== null ? leastSeen.filter((q) => q.id !== lastQuestionId) : leastSeen;

  let pool: NextQuestionPayload[];
  if (withoutImmediateRepeat.length > 0) {
    pool = withoutImmediateRepeat;
  } else if (lastQuestionId !== null && eligible.length > 1) {
    pool = eligible.filter((q) => q.id !== lastQuestionId);
  } else {
    pool = leastSeen;
  }

  // Priority 1: If in Remedial Mode, prefer remedial/scaffolding questions on the remedial topic
  if (options.inRemedialMode && options.remedialTopicId) {
    const remedialExact = pool.find(
      (q) => q.topicId === options.remedialTopicId && q.isRemedial,
    );
    if (remedialExact) return remedialExact;

    const easySameTopic = pool.find(
      (q) => q.topicId === options.remedialTopicId && q.difficulty === "mudah",
    );
    if (easySameTopic) return easySameTopic;

    const anyRemedial = pool.find((q) => q.isRemedial);
    if (anyRemedial) return anyRemedial;
  }

  // Priority 2: Match current adaptive difficulty (prefer non-remedial first in normal mode)
  const diffNonRemedial = pool.find(
    (q) => q.difficulty === options.currentDifficulty && !q.isRemedial,
  );
  if (diffNonRemedial) return diffNonRemedial;

  const diffAny = pool.find((q) => q.difficulty === options.currentDifficulty);
  if (diffAny) return diffAny;

  // Priority 3: Nearest difficulty fallback
  const order: Difficulty[] =
    options.currentDifficulty === "hots"
      ? ["hots", "sedang", "mudah"]
      : options.currentDifficulty === "sedang"
        ? ["sedang", "mudah", "hots"]
        : ["mudah", "sedang", "hots"];

  for (const level of order) {
    const candidate = pool.find((q) => q.difficulty === level);
    if (candidate) return candidate;
  }

  return pool[0] ?? null;
}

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
  viewer: Viewer;
}): Promise<NextQuestionPayload | null> {
  const answeredRows = await db
    .select({ questionId: practiceAnswers.questionId })
    .from(practiceAnswers)
    .where(eq(practiceAnswers.sessionId, params.sessionId))
    .orderBy(asc(practiceAnswers.id));

  const seenQuestionIds = answeredRows.map((r) => r.questionId);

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
      visibility: bankQuestions.visibility,
      ownerInstitutionId: bankQuestions.ownerInstitutionId,
    })
    .from(bankQuestions)
    .innerJoin(topics, eq(bankQuestions.topicId, topics.id))
    .where(
      params.topicId
        ? and(eq(bankQuestions.subjectId, params.subjectId), eq(bankQuestions.topicId, params.topicId))
        : eq(bankQuestions.subjectId, params.subjectId),
    );

  const eligible = allSubjectQuestions
    .filter((q) => (params.allowPremium || !q.isPremium) && canViewQuestion(q, params.viewer))
    .map(({ visibility, ownerInstitutionId, ...payload }) => {
      void visibility;
      void ownerInstitutionId;
      return payload;
    });

  return selectQuestionFromPool(eligible, seenQuestionIds, {
    currentDifficulty: params.currentDifficulty,
    inRemedialMode: params.inRemedialMode,
    remedialTopicId: params.remedialTopicId,
  });
}
