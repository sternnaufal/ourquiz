import assert from "node:assert/strict";
import test from "node:test";

import { evaluateAdaptiveStep, type AdaptiveState } from "../src/lib/ourquiz/adaptive";
import { buildProactiveNotifications, computeTopicMastery } from "../src/lib/ourquiz/analytics";
import { selectQuestionFromPool, type NextQuestionPayload } from "../src/lib/ourquiz/session-engine";

function makeBaseState(overrides: Partial<AdaptiveState> = {}): AdaptiveState {
  return {
    currentDifficulty: "mudah",
    inRemedialMode: false,
    remedialTopicId: null,
    remedialStreak: 0,
    returnDifficulty: null,
    consecutiveWrongOnTopic: 0,
    lastWrongTopicId: null,
    levelWindowAnswered: 0,
    levelWindowCorrect: 0,
    ...overrides,
  };
}

test("Mudah -> Sedang setelah 5 soal Mudah dengan rata-rata >= 75%", () => {
  let state = makeBaseState({ currentDifficulty: "mudah" });
  const results = [true, true, true, false, true]; // 4/5 = 80%
  let lastTransitionType = "none";

  for (const ok of results) {
    const res = evaluateAdaptiveStep(state, { isCorrect: ok, topicId: 1 });
    state = res.nextState;
    lastTransitionType = res.transition.type;
  }

  assert.equal(lastTransitionType, "level_up");
  assert.equal(state.currentDifficulty, "sedang");
  assert.equal(state.levelWindowAnswered, 0);
});

test("Sedang -> HOTS setelah 8 soal Sedang dengan rata-rata >= 85%", () => {
  let state = makeBaseState({ currentDifficulty: "sedang" });
  const results = [true, true, true, true, true, true, true, false]; // 7/8 = 88%
  let lastTransitionType = "none";

  for (const ok of results) {
    const res = evaluateAdaptiveStep(state, { isCorrect: ok, topicId: 1 });
    state = res.nextState;
    lastTransitionType = res.transition.type;
  }

  assert.equal(lastTransitionType, "level_up");
  assert.equal(state.currentDifficulty, "hots");
});

test("Sedang -> Mudah setelah 8 soal Sedang dengan rata-rata <= 40%", () => {
  let state = makeBaseState({ currentDifficulty: "sedang" });
  // Interleave topics so remedial isn't triggered by 2 consecutive wrong on same topic
  const steps = [
    { ok: false, topicId: 1 },
    { ok: true, topicId: 2 },
    { ok: false, topicId: 2 },
    { ok: true, topicId: 1 },
    { ok: false, topicId: 1 },
    { ok: false, topicId: 2 },
    { ok: false, topicId: 1 },
    { ok: true, topicId: 2 },
  ]; // 3/8 = 38% <= 40%
  let lastTransitionType = "none";

  for (const s of steps) {
    const res = evaluateAdaptiveStep(state, { isCorrect: s.ok, topicId: s.topicId });
    state = res.nextState;
    lastTransitionType = res.transition.type;
  }

  assert.equal(lastTransitionType, "level_down");
  assert.equal(state.currentDifficulty, "mudah");
});

test("HOTS -> Sedang setelah 5 soal HOTS dengan rata-rata <= 60%", () => {
  let state = makeBaseState({ currentDifficulty: "hots" });
  const steps = [
    { ok: true, topicId: 1 },
    { ok: false, topicId: 1 },
    { ok: true, topicId: 2 },
    { ok: false, topicId: 2 },
    { ok: true, topicId: 1 },
  ]; // 3/5 = 60%
  let lastTransitionType = "none";

  for (const s of steps) {
    const res = evaluateAdaptiveStep(state, { isCorrect: s.ok, topicId: s.topicId });
    state = res.nextState;
    lastTransitionType = res.transition.type;
  }

  assert.equal(lastTransitionType, "level_down");
  assert.equal(state.currentDifficulty, "sedang");
});

test("Remedial System aktif setelah 2x salah berturut-turut di topik sama, lalu pulih setelah 2x benar", () => {
  let state = makeBaseState({ currentDifficulty: "sedang" });

  let res = evaluateAdaptiveStep(state, { isCorrect: false, topicId: 10 });
  state = res.nextState;
  assert.equal(state.inRemedialMode, false);

  res = evaluateAdaptiveStep(state, { isCorrect: false, topicId: 10 });
  state = res.nextState;
  assert.equal(res.transition.type, "remedial_entered");
  assert.equal(state.inRemedialMode, true);
  assert.equal(state.remedialTopicId, 10);
  assert.equal(state.returnDifficulty, "sedang");

  // Jawab benar 1x di remedial
  res = evaluateAdaptiveStep(state, { isCorrect: true, topicId: 10 });
  state = res.nextState;
  assert.equal(state.inRemedialMode, true);
  assert.equal(state.remedialStreak, 1);

  // Jawab benar ke-2 di remedial -> selesai & kembali ke level Sedang
  res = evaluateAdaptiveStep(state, { isCorrect: true, topicId: 10 });
  state = res.nextState;
  assert.equal(res.transition.type, "remedial_completed");
  assert.equal(state.inRemedialMode, false);
  assert.equal(state.currentDifficulty, "sedang");
});

test("Proactive Overview Report menghasilkan diagnosis mikro dan CTA latihan", () => {
  const mastery = computeTopicMastery([
    {
      topicId: 1,
      topicName: "Aljabar",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "mudah",
      isCorrect: false,
      wasRemedial: false,
      timeSpentSec: 20,
      answeredAt: "2026-11-23T09:00:00Z",
    },
    {
      topicId: 1,
      topicName: "Aljabar",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "mudah",
      isCorrect: true,
      wasRemedial: false,
      timeSpentSec: 18,
      answeredAt: "2026-11-23T09:01:00Z",
    },
    {
      topicId: 1,
      topicName: "Aljabar",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "sedang",
      isCorrect: true,
      wasRemedial: false,
      timeSpentSec: 16,
      answeredAt: "2026-11-23T09:02:00Z",
    },
    {
      topicId: 1,
      topicName: "Aljabar",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "sedang",
      isCorrect: true,
      wasRemedial: false,
      timeSpentSec: 15,
      answeredAt: "2026-11-23T09:03:00Z",
    },
    {
      topicId: 2,
      topicName: "Geometri",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "mudah",
      isCorrect: true,
      wasRemedial: false,
      timeSpentSec: 15,
      answeredAt: "2026-11-23T09:04:00Z",
    },
    {
      topicId: 2,
      topicName: "Geometri",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "mudah",
      isCorrect: true,
      wasRemedial: false,
      timeSpentSec: 17,
      answeredAt: "2026-11-23T09:05:00Z",
    },
    {
      topicId: 2,
      topicName: "Geometri",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "sedang",
      isCorrect: false,
      wasRemedial: false,
      timeSpentSec: 39,
      answeredAt: "2026-11-23T09:06:00Z",
    },
    {
      topicId: 2,
      topicName: "Geometri",
      subjectId: 1,
      subjectName: "Matematika",
      difficulty: "sedang",
      isCorrect: false,
      wasRemedial: false,
      timeSpentSec: 45,
      answeredAt: "2026-11-23T09:07:00Z",
    },
  ]);

  const notifications = buildProactiveNotifications(mastery, 1);
  assert.ok(notifications.length >= 1);
  assert.match(notifications[0].message, /Aljabar/i);
  assert.match(notifications[0].message, /Geometri/i);
});

test("selectQuestionFromPool tidak mengulang soal berturut-turut dan merotasi soal paling jarang muncul", () => {
  const makeQ = (id: number, difficulty: "mudah" | "sedang" | "hots"): NextQuestionPayload => ({
    id,
    topicId: 1,
    topicName: "Silogisme",
    difficulty,
    isRemedial: false,
    isPremium: true,
    text: `Soal ${id}`,
    optionA: "A",
    optionB: "B",
    optionC: "C",
    optionD: "D",
    partnerAuthor: "Mitra",
  });

  const eligible = [makeQ(1, "mudah"), makeQ(2, "sedang"), makeQ(3, "hots")];
  const seen: number[] = [];

  for (let i = 0; i < 6; i++) {
    const picked = selectQuestionFromPool(eligible, seen, {
      currentDifficulty: "hots",
      inRemedialMode: false,
      remedialTopicId: null,
    });
    assert.ok(picked);
    if (seen.length > 0) {
      assert.notEqual(picked.id, seen[seen.length - 1], "Tidak boleh mengulang soal yang persis sebelumnya");
    }
    seen.push(picked.id);
  }

  // Dalam 6 putaran untuk 3 soal, setiap soal harus muncul tepat 2 kali
  assert.equal(seen.filter((id) => id === 1).length, 2);
  assert.equal(seen.filter((id) => id === 2).length, 2);
  assert.equal(seen.filter((id) => id === 3).length, 2);
});
