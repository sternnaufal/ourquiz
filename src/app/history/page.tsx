import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Crown } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/session";
import { db, practiceSessions, subjects } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "admin" || user.role === "institution_admin") {
    redirect("/admin");
  }

  const sessions = await db
    .select({
      id: practiceSessions.id,
      subjectName: subjects.name,
      category: subjects.category,
      isPremium: subjects.isPremium,
      mode: practiceSessions.mode,
      initialDifficulty: practiceSessions.initialDifficulty,
      currentDifficulty: practiceSessions.currentDifficulty,
      targetQuestions: practiceSessions.targetQuestions,
      answeredCount: practiceSessions.answeredCount,
      correctCount: practiceSessions.correctCount,
      status: practiceSessions.status,
      startedAt: practiceSessions.startedAt,
    })
    .from(practiceSessions)
    .innerJoin(subjects, eq(practiceSessions.subjectId, subjects.id))
    .where(eq(practiceSessions.userId, user.id))
    .orderBy(desc(practiceSessions.startedAt));

  return (
    <AppShell user={user}>
      <div className="space-y-6 fade-in">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Arsip Belajar Pribadi
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              Riwayat Sesi Latihan
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Buka kembali sesi mana pun untuk meninjau pembahasan mitra pendidik atau melanjutkan sesi yang tertunda.
            </p>
          </div>
          <Link href="/bank-soal" className="oq-btn-primary shrink-0">
            <BookOpen size={16} /> Mulai Sesi Baru
          </Link>
        </div>

        {sessions.length === 0 ? (
          <div className="oq-card p-10 text-center">
            <p className="text-sm text-slate-300">Belum ada riwayat sesi latihan.</p>
            <Link href="/bank-soal" className="oq-btn-primary mt-4 text-xs">
              Buka Bank Soal
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {sessions.map((s) => {
              const pct =
                s.answeredCount > 0 ? Math.round((s.correctCount / s.answeredCount) * 100) : 0;
              const dateLabel = new Date(s.startedAt).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              });
              return (
                <Link
                  key={s.id}
                  href={`/practice/${s.id}`}
                  className="oq-card-interactive flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                        {s.category}
                      </span>
                      {s.isPremium ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          <Crown size={11} /> Premium
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Clock size={12} /> {dateLabel}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-white">{s.subjectName}</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Progres: <strong className="text-slate-200">{s.answeredCount}/{s.targetQuestions} soal</strong> ·
                      Evolusi Level:{" "}
                      <strong className="uppercase text-cyan-300">
                        {s.initialDifficulty} → {s.currentDifficulty}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right">
                      <p className="text-xl font-bold text-white">{pct}%</p>
                      <p className="inline-flex items-center gap-1 text-xs text-emerald-300">
                        <CheckCircle2 size={12} /> {s.correctCount} benar
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-300">
                      {s.status === "completed" ? "Review" : "Lanjutkan"}
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
