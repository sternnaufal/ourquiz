import type { Difficulty } from "@/lib/db/schema";

export type AnswerMetricRow = {
  topicId: number;
  topicName: string;
  subjectId: number;
  subjectName: string;
  difficulty: Difficulty;
  isCorrect: boolean;
  wasRemedial: boolean;
  timeSpentSec: number;
  answeredAt: string;
};

export type TopicMasteryItem = {
  topicId: number;
  topicName: string;
  subjectId: number;
  subjectName: string;
  totalAnswered: number;
  correctCount: number;
  masteryPercent: number;
  avgTimeSec: number;
  accuracyDelta: number; // recent vs earlier
  speedDeltaSec: number; // positive means slower recently
  recommendedDifficulty: Difficulty;
  targetMastery: number;
  ctaLabel: string;
};

export type ProactiveNotification = {
  id: string;
  severity: "insight" | "focus" | "celebration";
  badge: string;
  title: string;
  message: string;
  ctaLabel: string;
  subjectId: number;
  topicId?: number;
  difficulty: Difficulty;
  targetQuestions: number;
};

export function computeTopicMastery(rows: AnswerMetricRow[]): TopicMasteryItem[] {
  const byTopic = new Map<number, AnswerMetricRow[]>();
  for (const row of rows) {
    const list = byTopic.get(row.topicId) ?? [];
    list.push(row);
    byTopic.set(row.topicId, list);
  }

  const items: TopicMasteryItem[] = [];

  for (const [topicId, list] of byTopic.entries()) {
    const sorted = [...list].sort((a, b) => a.answeredAt.localeCompare(b.answeredAt));
    const total = sorted.length;
    const correct = sorted.filter((r) => r.isCorrect).length;
    const masteryPercent = total > 0 ? Math.round((correct / total) * 100) : 0;
    const avgTimeSec =
      total > 0
        ? Math.round(sorted.reduce((sum, r) => sum + r.timeSpentSec, 0) / total)
        : 0;

    // Split into earlier half and recent half to compute micro-diagnosis trends
    let accuracyDelta = 0;
    let speedDeltaSec = 0;
    if (total >= 4) {
      const mid = Math.floor(total / 2);
      const earlier = sorted.slice(0, mid);
      const recent = sorted.slice(mid);
      const earlierAcc =
        (earlier.filter((r) => r.isCorrect).length / earlier.length) * 100;
      const recentAcc =
        (recent.filter((r) => r.isCorrect).length / recent.length) * 100;
      accuracyDelta = Math.round(recentAcc - earlierAcc);

      const earlierSpeed =
        earlier.reduce((sum, r) => sum + r.timeSpentSec, 0) / earlier.length;
      const recentSpeed =
        recent.reduce((sum, r) => sum + r.timeSpentSec, 0) / recent.length;
      speedDeltaSec = Math.round(recentSpeed - earlierSpeed);
    }

    const recommendedDifficulty: Difficulty =
      masteryPercent >= 85 ? "hots" : masteryPercent >= 60 ? "sedang" : "mudah";

    const targetMastery = Math.min(100, Math.max(masteryPercent + 15, 80));
    const sample = sorted[0];

    items.push({
      topicId,
      topicName: sample.topicName,
      subjectId: sample.subjectId,
      subjectName: sample.subjectName,
      totalAnswered: total,
      correctCount: correct,
      masteryPercent,
      avgTimeSec,
      accuracyDelta,
      speedDeltaSec,
      recommendedDifficulty,
      targetMastery,
      ctaLabel:
        masteryPercent >= 90
          ? `Uji kemampuan dengan 5 soal HOTS ${sample.topicName}`
          : `Kerjakan 5 soal ${sample.topicName} hari ini untuk menaikkan penguasaan menjadi ${targetMastery}%`,
    });
  }

  return items.sort((a, b) => a.masteryPercent - b.masteryPercent);
}

export function buildProactiveNotifications(
  mastery: TopicMasteryItem[],
  fallbackSubjectId?: number,
): ProactiveNotification[] {
  const notifications: ProactiveNotification[] = [];

  if (mastery.length === 0) {
    if (fallbackSubjectId) {
      notifications.push({
        id: "welcome-diagnostic",
        severity: "insight",
        badge: "Laporan Proaktif",
        title: "Mulai pemetaan kemampuan pertamamu",
        message:
          "Kerjakan 5 soal awal agar mesin Adaptive Learning OurQuiz dapat memetakan level dan kecepatan belajarmu secara real-time.",
        ctaLabel: "Mulai 5 Soal Pemanasan",
        subjectId: fallbackSubjectId,
        difficulty: "mudah",
        targetQuestions: 5,
      });
    }
    return notifications;
  }

  const bestImproving = [...mastery].sort((a, b) => b.accuracyDelta - a.accuracyDelta)[0];
  const slowestOrWeakest = [...mastery].sort(
    (a, b) => b.speedDeltaSec - a.speedDeltaSec || a.masteryPercent - b.masteryPercent,
  )[0];

  // Diagnosis mikro ala OurQuiz.pdf 5.3:
  // "Akurasi aljabar Anda naik 20%, tapi kecepatan menjawab geometri Anda menurun. Klik di sini untuk 5 soal pemanasan geometri."
  if (
    bestImproving &&
    slowestOrWeakest &&
    bestImproving.topicId !== slowestOrWeakest.topicId &&
    (bestImproving.accuracyDelta > 0 || slowestOrWeakest.speedDeltaSec > 0)
  ) {
    const accText =
      bestImproving.accuracyDelta > 0
        ? `Akurasi ${bestImproving.topicName} Anda naik ${bestImproving.accuracyDelta}%`
        : `Penguasaan ${bestImproving.topicName} Anda sudah mencapai ${bestImproving.masteryPercent}%`;

    const speedText =
      slowestOrWeakest.speedDeltaSec > 0
        ? `kecepatan menjawab ${slowestOrWeakest.topicName} Anda melambat (+${slowestOrWeakest.speedDeltaSec} dtk/soal)`
        : `akurasi ${slowestOrWeakest.topicName} masih di ${slowestOrWeakest.masteryPercent}%`;

    notifications.push({
      id: `micro-diag-${slowestOrWeakest.topicId}`,
      severity: "focus",
      badge: "Proactive Overview Report",
      title: `Diagnosis Mikro: Fokus ${slowestOrWeakest.topicName}`,
      message: `${accText}, tetapi ${speedText}. Klik tombol di bawah untuk 5 soal pemanasan ${slowestOrWeakest.topicName}.`,
      ctaLabel: `5 Soal Pemanasan ${slowestOrWeakest.topicName}`,
      subjectId: slowestOrWeakest.subjectId,
      topicId: slowestOrWeakest.topicId,
      difficulty: slowestOrWeakest.recommendedDifficulty,
      targetQuestions: 5,
    });
  }

  const weakest = mastery[0];
  if (weakest && weakest.masteryPercent < 75) {
    notifications.push({
      id: `weak-topic-${weakest.topicId}`,
      severity: "insight",
      badge: "Rekomendasi Latihan",
      title: `Tingkatkan penguasaan ${weakest.topicName}`,
      message: `Penguasaan ${weakest.topicName} saat ini ${weakest.masteryPercent}% (rata-rata ${weakest.avgTimeSec} detik/soal). Latihan terarah akan memicu sistem remedial jika ada konsep dasar yang belum kuat.`,
      ctaLabel: `Latihan ${weakest.topicName} (${weakest.recommendedDifficulty.toUpperCase()})`,
      subjectId: weakest.subjectId,
      topicId: weakest.topicId,
      difficulty: weakest.recommendedDifficulty,
      targetQuestions: 5,
    });
  }

  const strongest = mastery[mastery.length - 1];
  if (strongest && strongest.masteryPercent >= 80) {
    notifications.push({
      id: `hots-ready-${strongest.topicId}`,
      severity: "celebration",
      badge: "Siap Naik Level",
      title: `${strongest.topicName} siap tantangan HOTS!`,
      message: `Dengan akurasi ${strongest.masteryPercent}% dan kecepatan ${strongest.avgTimeSec} dtk/soal, kamu siap mencoba soal HOTS eksklusif dari mitra pendidik.`,
      ctaLabel: `Tantangan HOTS ${strongest.topicName}`,
      subjectId: strongest.subjectId,
      topicId: strongest.topicId,
      difficulty: "hots",
      targetQuestions: 5,
    });
  }

  return notifications.slice(0, 2);
}
