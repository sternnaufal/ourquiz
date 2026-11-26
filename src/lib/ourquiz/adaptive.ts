import type { Difficulty } from "@/lib/db/schema";

/**
 * Mesin Adaptive Learning & Remedial System OurQuiz
 * Sesuai dokumen spesifikasi OurQuiz.pdf (Bagian 5.1 & 5.2):
 *
 * Kenaikan Tingkat Kesulitan:
 * - Mudah -> Sedang : 5 Soal Mudah, rata-rata 75-100%
 * - Sedang -> HOTS  : 8 Soal Sedang, rata-rata 85-100%
 *
 * Penurunan Tingkat Kesulitan:
 * - Sedang -> Mudah : 8 Soal Sedang, rata-rata 0-40%
 * - HOTS -> Sedang  : 5 Soal HOTS, rata-rata 0-60%
 *
 * Remedial System (Scaffolding):
 * - Gagal 2x berturut-turut di topik yang sama -> masuk Mode Remedial (soal konsep dasar).
 * - Benar 2x berturut-turut di Mode Remedial -> fundamental kuat, kembali ke level sebelumnya.
 */

export const ADAPTIVE_RULES = {
  MUDAH_TO_SEDANG_MIN_QUESTIONS: 5,
  MUDAH_TO_SEDANG_MIN_AVG: 75,
  SEDANG_TO_HOTS_MIN_QUESTIONS: 8,
  SEDANG_TO_HOTS_MIN_AVG: 85,
  SEDANG_TO_MUDAH_MIN_QUESTIONS: 8,
  SEDANG_TO_MUDAH_MAX_AVG: 40,
  HOTS_TO_SEDANG_MIN_QUESTIONS: 5,
  HOTS_TO_SEDANG_MAX_AVG: 60,
  REMEDIAL_TRIGGER_STREAK: 2,
  REMEDIAL_EXIT_STREAK: 2,
} as const;

export type AdaptiveState = {
  currentDifficulty: Difficulty;
  inRemedialMode: boolean;
  remedialTopicId: number | null;
  remedialStreak: number;
  returnDifficulty: Difficulty | null;
  consecutiveWrongOnTopic: number;
  lastWrongTopicId: number | null;
  levelWindowAnswered: number;
  levelWindowCorrect: number;
};

export type AdaptiveTransition =
  | { type: "none" }
  | { type: "level_up"; from: Difficulty; to: Difficulty; average: number; message: string }
  | { type: "level_down"; from: Difficulty; to: Difficulty; average: number; message: string }
  | { type: "remedial_entered"; topicId: number; returnDifficulty: Difficulty; message: string }
  | { type: "remedial_completed"; topicId: number; restoredDifficulty: Difficulty; message: string };

export function evaluateAdaptiveStep(
  state: AdaptiveState,
  input: { isCorrect: boolean; topicId: number },
): { nextState: AdaptiveState; transition: AdaptiveTransition } {
  const next: AdaptiveState = { ...state };

  // 1. Jika sedang dalam Mode Remedial (Scaffolding Loop)
  if (state.inRemedialMode) {
    if (input.isCorrect) {
      next.remedialStreak = state.remedialStreak + 1;
      if (next.remedialStreak >= ADAPTIVE_RULES.REMEDIAL_EXIT_STREAK) {
        const restored = state.returnDifficulty ?? "sedang";
        next.inRemedialMode = false;
        next.remedialTopicId = null;
        next.remedialStreak = 0;
        next.returnDifficulty = null;
        next.consecutiveWrongOnTopic = 0;
        next.lastWrongTopicId = null;
        next.currentDifficulty = restored;
        return {
          nextState: next,
          transition: {
            type: "remedial_completed",
            topicId: input.topicId,
            restoredDifficulty: restored,
            message: `Momen "Aha!" Fundamental konsep dasar sudah kuat. Kamu kembali ke level ${restored.toUpperCase()}.`,
          },
        };
      }
      return { nextState: next, transition: { type: "none" } };
    } else {
      // Masih perlu penguatan konsep dasar
      next.remedialStreak = 0;
      return { nextState: next, transition: { type: "none" } };
    }
  }

  // 2. Mode Normal: perbarui jendela adaptif di level saat ini
  next.levelWindowAnswered = state.levelWindowAnswered + 1;
  next.levelWindowCorrect = state.levelWindowCorrect + (input.isCorrect ? 1 : 0);

  // Lacak kegagalan berulang pada satu topik spesifik (pemicu Remedial System)
  if (!input.isCorrect) {
    if (state.lastWrongTopicId === input.topicId) {
      next.consecutiveWrongOnTopic = state.consecutiveWrongOnTopic + 1;
    } else {
      next.lastWrongTopicId = input.topicId;
      next.consecutiveWrongOnTopic = 1;
    }

    if (next.consecutiveWrongOnTopic >= ADAPTIVE_RULES.REMEDIAL_TRIGGER_STREAK) {
      next.inRemedialMode = true;
      next.remedialTopicId = input.topicId;
      next.remedialStreak = 0;
      next.returnDifficulty = state.currentDifficulty;
      next.consecutiveWrongOnTopic = 0;
      next.lastWrongTopicId = null;
      return {
        nextState: next,
        transition: {
          type: "remedial_entered",
          topicId: input.topicId,
          returnDifficulty: state.currentDifficulty,
          message:
            "Mode Remedial aktif! Kita perkuat dulu pemahaman konsep dasar pada topik ini agar fondasimu makin mantap.",
        },
      };
    }
  } else {
    next.consecutiveWrongOnTopic = 0;
    next.lastWrongTopicId = null;
  }

  // 3. Evaluasi kenaikan / penurunan tingkat kesulitan berdasarkan tabel PDF 5.1
  const avg = Math.round((next.levelWindowCorrect / next.levelWindowAnswered) * 100);

  if (
    state.currentDifficulty === "mudah" &&
    next.levelWindowAnswered >= ADAPTIVE_RULES.MUDAH_TO_SEDANG_MIN_QUESTIONS &&
    avg >= ADAPTIVE_RULES.MUDAH_TO_SEDANG_MIN_AVG
  ) {
    next.currentDifficulty = "sedang";
    next.levelWindowAnswered = 0;
    next.levelWindowCorrect = 0;
    return {
      nextState: next,
      transition: {
        type: "level_up",
        from: "mudah",
        to: "sedang",
        average: avg,
        message: `Keren! Rata-rata ${avg}% pada 5 soal Mudah. Tingkat kesulitan naik ke SEDANG.`,
      },
    };
  }

  if (
    state.currentDifficulty === "sedang" &&
    next.levelWindowAnswered >= ADAPTIVE_RULES.SEDANG_TO_HOTS_MIN_QUESTIONS
  ) {
    if (avg >= ADAPTIVE_RULES.SEDANG_TO_HOTS_MIN_AVG) {
      next.currentDifficulty = "hots";
      next.levelWindowAnswered = 0;
      next.levelWindowCorrect = 0;
      return {
        nextState: next,
        transition: {
          type: "level_up",
          from: "sedang",
          to: "hots",
          average: avg,
          message: `Luar biasa! Rata-rata ${avg}% pada 8 soal Sedang. Tantangan naik ke level HOTS.`,
        },
      };
    }
    if (avg <= ADAPTIVE_RULES.SEDANG_TO_MUDAH_MAX_AVG) {
      next.currentDifficulty = "mudah";
      next.levelWindowAnswered = 0;
      next.levelWindowCorrect = 0;
      return {
        nextState: next,
        transition: {
          type: "level_down",
          from: "sedang",
          to: "mudah",
          average: avg,
          message: `Rata-rata ${avg}% pada 8 soal Sedang. Tingkat kesulitan diturunkan sementara ke MUDAH agar lebih nyaman.`,
        },
      };
    }
  }

  if (
    state.currentDifficulty === "hots" &&
    next.levelWindowAnswered >= ADAPTIVE_RULES.HOTS_TO_SEDANG_MIN_QUESTIONS &&
    avg <= ADAPTIVE_RULES.HOTS_TO_SEDANG_MAX_AVG
  ) {
    next.currentDifficulty = "sedang";
    next.levelWindowAnswered = 0;
    next.levelWindowCorrect = 0;
    return {
      nextState: next,
      transition: {
        type: "level_down",
        from: "hots",
        to: "sedang",
        average: avg,
        message: `Rata-rata ${avg}% pada 5 soal HOTS. Level disesuaikan ke SEDANG untuk menjaga ritme belajar.`,
      },
    };
  }

  return { nextState: next, transition: { type: "none" } };
}

export function getAdaptiveProgressHint(state: AdaptiveState): {
  requiredQuestions: number;
  currentQuestions: number;
  currentAvg: number;
  nextTargetLabel: string;
} {
  const avg =
    state.levelWindowAnswered > 0
      ? Math.round((state.levelWindowCorrect / state.levelWindowAnswered) * 100)
      : 0;

  if (state.inRemedialMode) {
    return {
      requiredQuestions: ADAPTIVE_RULES.REMEDIAL_EXIT_STREAK,
      currentQuestions: state.remedialStreak,
      currentAvg: avg,
      nextTargetLabel: `Jawab benar ${ADAPTIVE_RULES.REMEDIAL_EXIT_STREAK} soal konsep dasar berturut-turut untuk kembali ke level ${(state.returnDifficulty ?? "sedang").toUpperCase()}`,
    };
  }

  if (state.currentDifficulty === "mudah") {
    return {
      requiredQuestions: ADAPTIVE_RULES.MUDAH_TO_SEDANG_MIN_QUESTIONS,
      currentQuestions: state.levelWindowAnswered,
      currentAvg: avg,
      nextTargetLabel: "Butuh 5 soal Mudah dengan rata-rata >= 75% untuk naik ke Sedang",
    };
  }

  if (state.currentDifficulty === "sedang") {
    return {
      requiredQuestions: ADAPTIVE_RULES.SEDANG_TO_HOTS_MIN_QUESTIONS,
      currentQuestions: state.levelWindowAnswered,
      currentAvg: avg,
      nextTargetLabel: "Butuh 8 soal Sedang dengan rata-rata >= 85% untuk naik ke HOTS",
    };
  }

  return {
    requiredQuestions: ADAPTIVE_RULES.HOTS_TO_SEDANG_MIN_QUESTIONS,
    currentQuestions: state.levelWindowAnswered,
    currentAvg: avg,
    nextTargetLabel: "Pertahankan rata-rata > 60% per 5 soal HOTS agar tetap di level puncak",
  };
}
