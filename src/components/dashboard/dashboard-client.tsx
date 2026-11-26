"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { ProactiveNotification, TopicMasteryItem } from "@/lib/ourquiz/analytics";

type DashboardData = {
  user: {
    name: string;
    plan: "free" | "premium";
    targetExam: string;
    streakDays: number;
  };
  stats: {
    totalAnswered: number;
    totalCorrect: number;
    overallAccuracy: number;
    avgTimeSec: number;
    streakDays: number;
    sessionsCount: number;
    remedialCompletedCount: number;
  };
  proactiveNotifications: ProactiveNotification[];
  topicMastery: TopicMasteryItem[];
  recentSessions: {
    id: string;
    subjectName: string;
    currentDifficulty: string;
    answeredCount: number;
    correctCount: number;
    targetQuestions: number;
    status: string;
    startedAt: string;
  }[];
};

export function DashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        const json = (await res.json()) as { success?: boolean; data?: DashboardData };
        if (json.success && json.data) {
          setData(json.data);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const launchQuickPractice = async (params: {
    key: string;
    subjectId: number;
    topicId?: number;
    difficulty: "mudah" | "sedang" | "hots";
    targetQuestions: number;
    mode?: "adaptive" | "remedial_focus";
  }) => {
    setLaunchingKey(params.key);
    try {
      const res = await fetch("/api/practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: params.subjectId,
          topicId: params.topicId ?? null,
          difficulty: params.difficulty,
          targetQuestions: params.targetQuestions,
          mode: params.mode ?? "adaptive",
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: { sessionId: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error || "Gagal memulai sesi latihan.");
        return;
      }
      router.push(`/practice/${json.data.sessionId}`);
    } catch {
      toast.error("Gagal terhubung ke server.");
    } finally {
      setLaunchingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin text-cyan-400" />
        Memuat Actionable Progress Dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="oq-card p-6 text-sm text-slate-300">
        Data dashboard belum dapat dimuat. Silakan muat ulang halaman.
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Target: {data.user.targetExam}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Halo, {data.user.name.split(" ")[0]}! Siap naik level hari ini?
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Pantau penguasaan materimu secara empiris dan ikuti rekomendasi adaptif di bawah ini.
          </p>
        </div>
        <Link href="/bank-soal" className="oq-btn-primary shrink-0">
          <BookOpen size={16} />
          Pilih Mapel &amp; Mulai Latihan
        </Link>
      </section>

      {/* Stats Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Soal Dikerjakan",
            value: String(data.stats.totalAnswered),
            sub: `${data.stats.sessionsCount} sesi latihan`,
            icon: CheckCircle2,
            accent: "text-cyan-300",
          },
          {
            label: "Akurasi Rata-rata",
            value: `${data.stats.overallAccuracy}%`,
            sub: `${data.stats.totalCorrect} jawaban benar`,
            icon: TrendingUp,
            accent: "text-emerald-300",
          },
          {
            label: "Kecepatan Menjawab",
            value: data.stats.avgTimeSec > 0 ? `${data.stats.avgTimeSec} dtk` : "-",
            sub: "Rata-rata per soal",
            icon: Clock,
            accent: "text-teal-300",
          },
          {
            label: "Streak Belajar",
            value: `${data.stats.streakDays} hari`,
            sub: "Habit loop konsisten",
            icon: Flame,
            accent: "text-amber-300",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="oq-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <Icon size={17} className={stat.accent} />
              </div>
              <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Proactive Overview Report Notifications (PDF 5.3) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing size={18} className="text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Proactive Overview Report</h2>
          </div>
          <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            Diagnosis Otomatis
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {data.proactiveNotifications.map((notif) => {
            const isFocus = notif.severity === "focus";
            const isCelebration = notif.severity === "celebration";
            return (
              <article
                key={notif.id}
                className={`oq-card flex flex-col justify-between p-5 ${
                  isFocus
                    ? "border-amber-400/30 bg-amber-400/[0.04]"
                    : isCelebration
                      ? "border-emerald-400/30 bg-emerald-400/[0.04]"
                      : "border-cyan-400/25 bg-cyan-400/[0.04]"
                }`}
              >
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isFocus
                        ? "bg-amber-400/15 text-amber-300"
                        : isCelebration
                          ? "bg-emerald-400/15 text-emerald-300"
                          : "bg-cyan-400/15 text-cyan-300"
                    }`}
                  >
                    <Sparkles size={12} />
                    {notif.badge}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-white">{notif.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-300">{notif.message}</p>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    disabled={launchingKey !== null}
                    onClick={() =>
                      void launchQuickPractice({
                        key: notif.id,
                        subjectId: notif.subjectId,
                        topicId: notif.topicId,
                        difficulty: notif.difficulty,
                        targetQuestions: notif.targetQuestions,
                      })
                    }
                    className="oq-btn-primary text-xs"
                  >
                    {launchingKey === notif.id ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Menyiapkan soal...
                      </>
                    ) : (
                      <>
                        <Play size={14} /> {notif.ctaLabel}
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Actionable Progress Matrix + Recent Sessions */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        {/* Topic Mastery Matrix (PDF 6.2) */}
        <section className="oq-card p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-teal-400" />
              <h2 className="text-lg font-bold text-white">Matriks Penguasaan Materi</h2>
            </div>
            <span className="text-xs text-slate-400">{data.topicMastery.length} topik terlacak</span>
          </div>

          {data.topicMastery.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-6 text-center">
              <p className="text-sm text-slate-300">
                Belum ada data penguasaan materi. Kerjakan 1 sesi latihan pertamamu!
              </p>
              <Link href="/bank-soal" className="oq-btn-primary mt-4 text-xs">
                Buka Katalog Bank Soal
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {data.topicMastery.map((item) => {
                const barColor =
                  item.masteryPercent >= 80
                    ? "from-emerald-400 to-teal-400"
                    : item.masteryPercent >= 60
                      ? "from-cyan-400 to-teal-400"
                      : "from-amber-400 to-rose-400";
                return (
                  <div
                    key={item.topicId}
                    className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">{item.subjectName}</p>
                        <h3 className="text-sm font-bold text-white">{item.topicName}</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-cyan-300">
                          {item.masteryPercent}%
                        </span>
                        <p className="text-[11px] text-slate-400">
                          {item.correctCount}/{item.totalAnswered} benar · {item.avgTimeSec} dtk/soal
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                        style={{ width: `${Math.max(6, item.masteryPercent)}%` }}
                      />
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-slate-400">
                        Rekomendasi level:{" "}
                        <strong className="uppercase text-slate-200">
                          {item.recommendedDifficulty}
                        </strong>
                      </span>
                      <button
                        type="button"
                        disabled={launchingKey !== null}
                        onClick={() =>
                          void launchQuickPractice({
                            key: `topic-${item.topicId}`,
                            subjectId: item.subjectId,
                            topicId: item.topicId,
                            difficulty: item.recommendedDifficulty,
                            targetQuestions: 5,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-400/20"
                      >
                        {launchingKey === `topic-${item.topicId}` ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <ArrowRight size={13} />
                        )}
                        {item.ctaLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Practice Sessions */}
        <section className="oq-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Riwayat Terakhir</h2>
            <Link href="/history" className="text-xs font-semibold text-cyan-300 hover:underline">
              Lihat semua
            </Link>
          </div>

          {data.recentSessions.length === 0 ? (
            <p className="mt-5 text-sm text-slate-400">Belum ada sesi latihan tersimpan.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.recentSessions.slice(0, 6).map((s) => {
                const pct =
                  s.answeredCount > 0 ? Math.round((s.correctCount / s.answeredCount) * 100) : 0;
                return (
                  <Link
                    key={s.id}
                    href={`/practice/${s.id}`}
                    className="block rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 transition hover:border-cyan-400/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-100">
                        {s.subjectName}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          s.status === "completed"
                            ? "bg-emerald-400/15 text-emerald-300"
                            : "bg-cyan-400/15 text-cyan-300"
                        }`}
                      >
                        {s.status === "completed" ? `${pct}%` : "Lanjutkan"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {s.answeredCount}/{s.targetQuestions} soal · Level akhir:{" "}
                      <span className="uppercase text-slate-200">{s.currentDifficulty}</span>
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
