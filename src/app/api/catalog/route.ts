import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { bankQuestions, db, practiceAnswers, subjects, topics } from "@/lib/db";
import { canViewQuestion } from "@/lib/membership";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();

    const allSubjects = await db.select().from(subjects);
    const allTopics = await db.select().from(topics);
    const allQuestionsRaw = await db
      .select({
        id: bankQuestions.id,
        subjectId: bankQuestions.subjectId,
        topicId: bankQuestions.topicId,
        difficulty: bankQuestions.difficulty,
        isRemedial: bankQuestions.isRemedial,
        isPremium: bankQuestions.isPremium,
        visibility: bankQuestions.visibility,
        ownerInstitutionId: bankQuestions.ownerInstitutionId,
      })
      .from(bankQuestions);
    const viewer = {
      isStaff: user?.role === "admin",
      institutionId: user?.institutionId ?? null,
      exclusiveInstitutionIds: user?.exclusiveInstitutionIds ?? [],
    };
    const allQuestions = allQuestionsRaw.filter((q) => canViewQuestion(q, viewer));

    const userAnswers = user
      ? await db
          .select({
            topicId: practiceAnswers.topicId,
            isCorrect: practiceAnswers.isCorrect,
          })
          .from(practiceAnswers)
          .where(eq(practiceAnswers.userId, user.id))
      : [];

    const masteryByTopic = new Map<number, { total: number; correct: number }>();
    for (const row of userAnswers) {
      const cur = masteryByTopic.get(row.topicId) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (row.isCorrect) cur.correct += 1;
      masteryByTopic.set(row.topicId, cur);
    }

    const catalog = allSubjects.map((subj) => {
      const subjTopics = allTopics
        .filter((t) => t.subjectId === subj.id)
        .map((t) => {
          const qs = allQuestions.filter((q) => q.topicId === t.id);
          const stat = masteryByTopic.get(t.id);
          return {
            id: t.id,
            slug: t.slug,
            name: t.name,
            description: t.description,
            questionCount: qs.length,
            counts: {
              mudah: qs.filter((q) => q.difficulty === "mudah").length,
              sedang: qs.filter((q) => q.difficulty === "sedang").length,
              hots: qs.filter((q) => q.difficulty === "hots").length,
              remedial: qs.filter((q) => q.isRemedial).length,
            },
            masteryPercent: stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : null,
            answeredCount: stat?.total ?? 0,
          };
        });

      const subjQs = allQuestions.filter((q) => q.subjectId === subj.id);
      return {
        id: subj.id,
        slug: subj.slug,
        name: subj.name,
        category: subj.category,
        description: subj.description,
        partnerName: subj.partnerName,
        isPremium: subj.isPremium,
        totalQuestions: subjQs.length,
        counts: {
          mudah: subjQs.filter((q) => q.difficulty === "mudah").length,
          sedang: subjQs.filter((q) => q.difficulty === "sedang").length,
          hots: subjQs.filter((q) => q.difficulty === "hots").length,
        },
        topics: subjTopics,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        userPlan: user?.plan === "premium" || user?.role === "admin" ? "premium" : "free",
        premiumSource: user?.premiumSource ?? "none",
        subjects: catalog,
      },
    });
  } catch (error) {
    console.error("Catalog error:", error);
    return NextResponse.json({ success: false, error: "Gagal memuat katalog bank soal." }, { status: 500 });
  }
}
