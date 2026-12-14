"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  Clock,
  LifeBuoy,
  Lightbulb,
  Loader2,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";
import type { AdaptiveState, AdaptiveTransition } from "@/lib/ourquiz/adaptive";
import type { NextQuestionPayload } from "@/lib/ourquiz/session-engine";

type HistoryItem = {
  id: number;
  questionId: number;
  topicName: string;
  difficulty: "mudah" | "sedang" | "hots";
  wasRemedial: boolean;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
  timeSpentSec: number;
  transitionType: string;
  transitionMessage: string | null;
  questionText: string;
  explanation: string;
  conceptHint: string;
};

type SessionDetail = {
  id: string;
  subjectId: number;
  subjectName: string;
  subjectCategory: string;
  partnerName: string;
  topicName: string | null;
  mode: string;
  initialDifficulty: "mudah" | "sedang" | "hots";
  currentDifficulty: "mudah" | "sedang" | "hots";
  inRemedialMode: boolean;
  targetQuestions: number;
  answeredCount: number;
  correctCount: number;
  status: "in_progress" | "completed";
};

type AnswerFeedback = {
  isCorrect: boolean;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conceptHint: string;
  partnerAuthor: string;
  transition: AdaptiveTransition;
  adaptiveState: AdaptiveState;
  answeredCount: number;
  correctCount: number;
  targetQuestions: number;
  isCompleted: boolean;
  nextQuestion: NextQuestionPayload | null;
};

const LEVEL_STYLES = {
  mudah: "border-emerald-400/35 bg-emerald-400/12 text-emerald-300",
  sedang: "border-cyan-400/35 bg-cyan-400/12 text-cyan-300",
  hots: "border-purple-400/35 bg-purple-400/12 text-purple-300",
} as const;

export function PracticeArena({ sessionId }: { sessionId: string }) {
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [question, setQuestion] = useState<NextQuestionPayload | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<"A" | "B" | "C" | "D" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/practice/${sessionId}`, { cache: "no-store" });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: {
          session: SessionDetail;
          nextQuestion: NextQuestionPayload | null;
          history: HistoryItem[];
        };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error || "Sesi latihan tidak ditemukan.");
        return;
      }
      setSession(json.data.session);
      setQuestion(json.data.nextQuestion);
      setHistory(json.data.history);
      setElapsedSec(0);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const timer = setTimeout(() => void loadSession(), 0);
    return () => clearTimeout(timer);
  }, [loadSession]);

  // Per-question timer (pauses while viewing feedback or when session completed)
  useEffect(() => {
    if (!session || session.status !== "in_progress" || feedback || !question) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [session, feedback, question]);

  const submitAnswer = async () => {
    if (!question || !selected || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/practice/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedOption: selected,
          timeSpentSec: Math.max(1, elapsedSec),
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: AnswerFeedback;
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error || "Gagal mengirim jawaban.");
        return;
      }

      const fb = json.data;
      setFeedback(fb);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              currentDifficulty: fb.adaptiveState.currentDifficulty,
              inRemedialMode: fb.adaptiveState.inRemedialMode,
              answeredCount: fb.answeredCount,
              correctCount: fb.correctCount,
              status: fb.isCompleted ? "completed" : "in_progress",
            }
          : prev,
      );

      if (fb.transition.type === "level_up") {
        toast.success(`Level Naik ke ${fb.transition.to.toUpperCase()}!`);
      } else if (fb.transition.type === "remedial_entered") {
        toast.warning("Mode Remedial Scaffolding aktif untuk memperkuat konsep dasar.");
      } else if (fb.transition.type === "remedial_completed") {
        toast.success('Momen "Aha!" Fundamental konsep dasar sudah kuat.');
      }
    } catch {
      toast.error("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!feedback) return;
    if (feedback.isCompleted) {
      setFeedback(null);
      setSelected(null);
      void loadSession();
      return;
    }
    setQuestion(feedback.nextQuestion);
    setFeedback(null);
    setSelected(null);
    setElapsedSec(0);
  };

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center gap-3 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin text-cyan-400" />
        Menyiapkan Arena Latihan Adaptif...
      </main>
    );
  }

  if (error || !session) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
        <OurQuizBrand href="/dashboard" className="mb-6" />
        <div className="oq-card max-w-md p-6">
          <p className="text-sm text-rose-300">{error || "Sesi tidak tersedia."}</p>
          <Link href="/bank-soal" className="oq-btn-primary mt-5">
            Kembali ke Bank Soal
          </Link>
        </div>
      </main>
    );
  }

  const progressPct = Math.min(
    100,
    Math.round((session.answeredCount / Math.max(1, session.targetQuestions)) * 100),
  );

  // COMPLETED SUMMARY VIEW
  if (session.status === "completed" && !feedback) {
    const accuracy =
      session.answeredCount > 0
        ? Math.round((session.correctCount / session.answeredCount) * 100)
        : 0;
    return (
      <div className="min-h-dvh pb-16">
        <header className="border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
            <OurQuizBrand compact href="/dashboard" />
            <Link href="/dashboard" className="oq-btn-secondary text-xs">
              <ArrowLeft size={14} /> Ke Dashboard
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-4xl space-y-6 px-4 pt-8 sm:px-6 fade-in">
          <section className="oq-card p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Trophy size={14} /> Sesi Latihan Adaptif Selesai
            </div>
            <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              {session.subjectName}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {session.topicName ? `Topik: ${session.topicName} · ` : ""}
              Progresmu sudah dicatat untuk memperbarui Matriks Penguasaan &amp; Proactive Overview Report.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Akurasi</p>
                <p className="mt-1 text-2xl font-bold text-cyan-300">{accuracy}%</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Jawaban Benar</p>
                <p className="mt-1 text-2xl font-bold text-emerald-300">
                  {session.correctCount}/{session.answeredCount}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Level Awal</p>
                <p className="mt-1 text-lg font-bold uppercase text-slate-200">
                  {session.initialDifficulty}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Level Akhir</p>
                <p className="mt-1 text-lg font-bold uppercase text-cyan-300">
                  {session.currentDifficulty}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard" className="oq-btn-primary">
                Lihat Proactive Report di Dashboard
                <ArrowRight size={15} />
              </Link>
              <Link href="/bank-soal" className="oq-btn-secondary">
                Latihan Topik Lain
              </Link>
            </div>
          </section>

          {/* Detailed Question & Explanation Review */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Review Soal &amp; Pembahasan</h2>
            {history.map((item, idx) => (
              <article key={item.id} className="oq-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-300">Soal #{idx + 1}</span>
                    <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-slate-300">
                      {item.topicName}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-semibold uppercase ${LEVEL_STYLES[item.difficulty]}`}
                    >
                      {item.difficulty}
                    </span>
                    {item.wasRemedial ? (
                      <span className="rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-0.5 font-semibold text-amber-300">
                        Remedial
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      item.isCorrect ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {item.isCorrect ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {item.isCorrect ? "Benar" : `Salah (Kunci: ${item.correctOption})`} ·{" "}
                    {item.timeSpentSec} dtk
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-slate-100">{item.questionText}</p>
                <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs leading-6 text-slate-300">
                  <strong className="text-cyan-300">Pembahasan:</strong> {item.explanation}
                </div>
                {item.transitionMessage ? (
                  <p className="mt-2.5 text-xs font-medium text-teal-300">
                    ↳ Adaptasi: {item.transitionMessage}
                  </p>
                ) : null}
              </article>
            ))}
          </section>
        </main>
      </div>
    );
  }

  // ACTIVE QUESTION VIEW
  const options = question
    ? ([
        ["A", question.optionA],
        ["B", question.optionB],
        ["C", question.optionC],
        ["D", question.optionD],
      ] as const)
    : [];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Focused Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
            >
              <ArrowLeft size={15} /> Keluar Sesi
            </Link>

            <div className="flex items-center gap-2">
              {session.inRemedialMode ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                  <LifeBuoy size={12} /> MODE REMEDIAL
                </span>
              ) : null}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${LEVEL_STYLES[session.currentDifficulty]}`}
              >
                <BrainCircuit size={12} /> {session.currentDifficulty}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                <Clock size={12} className="text-cyan-400" /> {elapsedSec}s
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-teal-400 transition-all duration-300"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {Math.min(session.answeredCount + (feedback ? 0 : 1), session.targetQuestions)} /{" "}
              {session.targetQuestions}
            </span>
          </div>
        </div>
      </header>

      {/* Arena Body */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {question ? (
          <div className="space-y-5 fade-in">
            {/* Remedial Scaffolding Notice */}
            {session.inRemedialMode && !feedback ? (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.07] p-4 text-xs leading-5 text-amber-200">
                <div className="flex items-center gap-2 font-bold">
                  <LifeBuoy size={15} /> Pendampingan Remedial Aktif
                </div>
                <p className="mt-1 text-amber-200/85">
                  Santai, ini bukan hukuman! Sistem menyisipkan soal penguatan konsep dasar agar
                  fundamentalmu kokoh sebelum kembali ke level utama.
                </p>
              </div>
            ) : null}

            {/* Question Card */}
            <section className="oq-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-cyan-300">
                  {session.subjectName} · {question.topicName}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Award size={13} className="text-teal-400" /> {question.partnerAuthor}
                </span>
              </div>

              <h1 className="mt-4 text-lg font-semibold leading-8 text-white sm:text-xl">
                {question.text}
              </h1>

              {/* Options */}
              <div className="mt-6 space-y-3">
                {options.map(([key, text]) => {
                  const isPicked = selected === key;
                  let style =
                    "border-slate-800 bg-slate-900/50 text-slate-200 hover:border-cyan-400/40 hover:bg-slate-900";

                  if (feedback) {
                    if (key === feedback.correctOption) {
                      style = "border-emerald-400 bg-emerald-400/15 text-emerald-100";
                    } else if (isPicked && !feedback.isCorrect) {
                      style = "border-rose-400 bg-rose-400/15 text-rose-100";
                    } else {
                      style = "border-slate-800/70 bg-slate-950/40 text-slate-500";
                    }
                  } else if (isPicked) {
                    style = "border-cyan-400 bg-cyan-400/15 text-white ring-1 ring-cyan-400/40";
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelected(key)}
                      className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition ${style}`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isPicked && !feedback
                            ? "bg-cyan-400 text-slate-950"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {key}
                      </span>
                      <span className="pt-0.5 text-sm leading-6">{text}</span>
                    </button>
                  );
                })}
              </div>

              {!feedback ? (
                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    disabled={!selected || submitting}
                    onClick={() => void submitAnswer()}
                    className="oq-btn-primary w-full sm:w-auto"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Memeriksa...
                      </>
                    ) : (
                      <>
                        Periksa Jawaban <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </section>

            {/* Instant Feedback & Real-Time Adaptive Transition */}
            {feedback ? (
              <section className="space-y-4 fade-in">
                {/* Real-time Adaptive Transition Banner */}
                {feedback.transition.type !== "none" ? (
                  <div
                    className={`rounded-2xl border p-4 text-sm ${
                      feedback.transition.type === "level_up" ||
                      feedback.transition.type === "remedial_completed"
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                        : "border-amber-400/40 bg-amber-400/10 text-amber-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <Sparkles size={16} />
                      <span>Mesin Adaptive Learning</span>
                    </div>
                    <p className="mt-1 text-xs leading-5">
                      {"message" in feedback.transition ? feedback.transition.message : ""}
                    </p>
                  </div>
                ) : null}

                {/* Explanation Card */}
                <div
                  className={`oq-card p-6 ${
                    feedback.isCorrect
                      ? "border-emerald-400/35 bg-emerald-400/[0.04]"
                      : "border-rose-400/35 bg-rose-400/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {feedback.isCorrect ? (
                      <CheckCircle2 size={20} className="text-emerald-400" />
                    ) : (
                      <XCircle size={20} className="text-rose-400" />
                    )}
                    <h2 className="text-base font-bold text-white">
                      {feedback.isCorrect
                        ? "Jawaban Tepat!"
                        : `Belum Tepat — Kunci Jawaban: ${feedback.correctOption}`}
                    </h2>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-200">{feedback.explanation}</p>

                  {feedback.conceptHint ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] p-3.5 text-xs leading-5 text-cyan-100">
                      <Lightbulb size={16} className="mt-0.5 shrink-0 text-cyan-300" />
                      <div>
                        <strong className="text-cyan-300">Inti Konsep:</strong>{" "}
                        {feedback.conceptHint}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-5 flex justify-end">
                    <button type="button" onClick={handleNext} className="oq-btn-primary w-full sm:w-auto">
                      {feedback.isCompleted ? "Lihat Ringkasan Sesi" : "Soal Berikutnya"}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        ) : (
          <div className="oq-card p-6 text-center text-sm text-slate-300">
            Soal untuk konfigurasi ini belum tersedia.
          </div>
        )}
      </main>
    </div>
  );
}
