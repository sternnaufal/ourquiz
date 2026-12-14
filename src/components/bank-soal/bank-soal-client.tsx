"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  BrainCircuit,
  Crown,
  LifeBuoy,
  Loader2,
  Lock,
  Play,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type TopicItem = {
  id: number;
  slug: string;
  name: string;
  description: string;
  questionCount: number;
  counts: { mudah: number; sedang: number; hots: number; remedial: number };
  masteryPercent: number | null;
  answeredCount: number;
};

type SubjectItem = {
  id: number;
  slug: string;
  name: string;
  category: "UTBK-SNBT" | "Olimpiade" | "Perkuliahan" | "Umum";
  description: string;
  partnerName: string;
  isPremium: boolean;
  totalQuestions: number;
  counts: { mudah: number; sedang: number; hots: number };
  topics: TopicItem[];
};

const CATEGORIES = ["Semua", "UTBK-SNBT", "Perkuliahan", "Olimpiade"] as const;

export function BankSoalClient({ initialUserPlan = "free" }: { initialUserPlan?: "free" | "premium" }) {
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [userPlan, setUserPlan] = useState<"free" | "premium">(initialUserPlan);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Semua");
  const [search, setSearch] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<"mudah" | "sedang" | "hots">("mudah");
  const [targetQuestions, setTargetQuestions] = useState<number>(8);
  const [mode, setMode] = useState<"adaptive" | "remedial_focus">("adaptive");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/catalog", { cache: "no-store" });
        const json = (await res.json()) as {
          success?: boolean;
          data?: { userPlan: "free" | "premium"; subjects: SubjectItem[] };
        };
        if (json.success && json.data) {
          setUserPlan(json.data.userPlan);
          setSubjects(json.data.subjects);
          if (json.data.subjects.length > 0) {
            setSelectedSubjectId(json.data.subjects[0].id);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      const matchCat = category === "Semua" || s.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.topics.some((t) => t.name.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [subjects, category, search]);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? filteredSubjects[0] ?? null,
    [subjects, selectedSubjectId, filteredSubjects],
  );

  const isLocked = Boolean(activeSubject?.isPremium && userPlan !== "premium");

  const startPractice = async () => {
    if (!activeSubject || starting) return;
    if (isLocked) {
      toast.info("Aktifkan paket Premium terlebih dahulu untuk membuka bank soal eksklusif ini.");
      router.push("/premium");
      return;
    }

    setStarting(true);
    try {
      const res = await fetch("/api/practice/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: activeSubject.id,
          topicId: selectedTopicId,
          difficulty,
          targetQuestions,
          mode,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: { sessionId: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error || "Gagal memulai latihan.");
        return;
      }
      router.push(`/practice/${json.data.sessionId}`);
    } catch {
      toast.error("Gagal terhubung ke server.");
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin text-cyan-400" />
        Memuat Katalog Bank Soal...
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Katalog Bank Soal Kurasi Mitra
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Pilih Mata Pelajaran &amp; Atur Latihanmu
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Bebas pilih mata pelajaran, topik spesifik, dan tingkat kesulitan awal. Mesin adaptif
            akan menyesuaikan soal berikutnya secara real-time.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari mapel atau topik..."
            className="oq-input pl-10 text-sm"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? "bg-cyan-400 text-slate-950"
                : "border border-slate-800 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Grid: Subject List + Session Configurator */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Subjects */}
        <div className="space-y-4">
          {filteredSubjects.length === 0 ? (
            <div className="oq-card p-8 text-center text-sm text-slate-400">
              Tidak ada mata pelajaran yang cocok dengan pencarianmu.
            </div>
          ) : (
            filteredSubjects.map((subj) => {
              const selected = activeSubject?.id === subj.id;
              return (
                <article
                  key={subj.id}
                  onClick={() => {
                    setSelectedSubjectId(subj.id);
                    setSelectedTopicId(null);
                  }}
                  className={`cursor-pointer rounded-2xl border p-5 transition ${
                    selected
                      ? "border-cyan-400/60 bg-cyan-400/[0.06] shadow-lg shadow-cyan-950/30"
                      : "border-slate-800 bg-[#10182b] hover:border-slate-700"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                        {subj.category}
                      </span>
                      {subj.isPremium ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                          <Crown size={11} /> Eksklusif Premium
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      {subj.totalQuestions} soal tersedia
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-white">{subj.name}</h2>
                  <p className="mt-1 text-sm text-slate-400">{subj.description}</p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-teal-300">
                    <Award size={14} />
                    <span>{subj.partnerName}</span>
                  </div>

                  {/* Topic pills */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {subj.topics.map((t) => (
                      <span
                        key={t.id}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300"
                      >
                        {t.name}
                        {t.masteryPercent !== null ? (
                          <span className="ml-1.5 font-semibold text-cyan-300">
                            {t.masteryPercent}%
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Sticky Configurator */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {activeSubject ? (
            <div className="oq-card p-6">
              <div className="flex items-center gap-2 text-cyan-300">
                <SlidersHorizontal size={16} />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Konfigurasi Sesi Latihan
                </span>
              </div>
              <h3 className="mt-2 text-lg font-bold text-white">{activeSubject.name}</h3>

              {/* Topic Selector */}
              <div className="mt-5">
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Pilih Topik / Sub-tema
                </label>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTopicId(null)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                      selectedTopicId === null
                        ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-200"
                        : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen size={14} /> Semua Topik (Campuran Adaptif)
                    </span>
                    <span className="text-slate-400">{activeSubject.totalQuestions} soal</span>
                  </button>
                  {activeSubject.topics.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTopicId(t.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                        selectedTopicId === t.id
                          ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-200"
                          : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span>{t.name}</span>
                      <span className="text-slate-400">
                        {t.masteryPercent !== null ? `${t.masteryPercent}% · ` : ""}
                        {t.questionCount} soal
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Selector */}
              <div className="mt-5">
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Tingkat Kesulitan Awal
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "mudah", label: "Mudah" },
                      { key: "sedang", label: "Sedang" },
                      { key: "hots", label: "HOTS" },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.key}
                      type="button"
                      onClick={() => setDifficulty(lvl.key)}
                      className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                        difficulty === lvl.key
                          ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                          : "border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Selector */}
              <div className="mt-5">
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Mode Latihan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode("adaptive")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      mode === "adaptive"
                        ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                        : "border-slate-800 bg-slate-900/50 text-slate-400"
                    }`}
                  >
                    <BrainCircuit size={14} /> Adaptif Otomatis
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("remedial_focus")}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      mode === "remedial_focus"
                        ? "border-amber-400 bg-amber-400/15 text-amber-200"
                        : "border-slate-800 bg-slate-900/50 text-slate-400"
                    }`}
                  >
                    <LifeBuoy size={14} /> Penguatan Konsep
                  </button>
                </div>
              </div>

              {/* Target Questions */}
              <div className="mt-5">
                <label className="mb-2 block text-xs font-semibold text-slate-300">
                  Jumlah Soal per Sesi
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 8, 10, 15].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTargetQuestions(num)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        targetQuestions === num
                          ? "border-cyan-400 bg-cyan-400/15 text-cyan-200"
                          : "border-slate-800 bg-slate-900/50 text-slate-400"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {isLocked ? (
                <div className="mt-6 space-y-3">
                  <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 text-xs text-amber-200">
                    <div className="flex items-center gap-2 font-semibold">
                      <Lock size={14} /> Konten Eksklusif Anggota Premium
                    </div>
                    <p className="mt-1 text-amber-200/80">
                      Buka akses tak terbatas ke paket soal eksklusif mitra pendidik di halaman
                      Membership.
                    </p>
                  </div>
                  <Link href="/premium" className="oq-btn-primary w-full">
                    <Crown size={16} /> Aktifkan Akses Premium
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void startPractice()}
                  className="oq-btn-primary mt-6 w-full"
                >
                  {starting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Menyiapkan Sesi...
                    </>
                  ) : (
                    <>
                      <Play size={16} /> Mulai Latihan Adaptif
                    </>
                  )}
                </button>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
