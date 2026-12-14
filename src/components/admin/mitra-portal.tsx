"use client";

import {
  BookOpenCheck,
  Crown,
  LifeBuoy,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type SubjectRow = { id: number; name: string; category: string };
type TopicRow = { id: number; subjectId: number; name: string };
type QuestionRow = {
  id: number;
  subjectId: number;
  subjectName: string;
  topicId: number;
  topicName: string;
  difficulty: "mudah" | "sedang" | "hots";
  isRemedial: boolean;
  isPremium: boolean;
  visibility: Visibility;
  text: string;
  correctOption: string;
  partnerAuthor: string;
};

type Visibility = "public" | "closed" | "exclusive";

type AdminData = {
  quota: { tier: "biasa" | "premium" | null; used: number; limit: number | null } | null;
  metrics: {
    totalLearners: number;
    premiumLearners: number;
    totalSessions: number;
    totalQuestions: number;
    remedialQuestions: number;
  };
  subjects: SubjectRow[];
  topics: TopicRow[];
  questions: QuestionRow[];
};

export function MitraPortalClient({
  role,
}: {
  role: "admin" | "institution_admin";
}) {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [subjectId, setSubjectId] = useState<number>(0);
  const [topicId, setTopicId] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<"mudah" | "sedang" | "hots">("mudah");
  const [isRemedial, setIsRemedial] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const isInstitution = role === "institution_admin";
  const [text, setText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [correctOption, setCorrectOption] = useState<"A" | "B" | "C" | "D">("A");
  const [explanation, setExplanation] = useState("");
  const [conceptHint, setConceptHint] = useState("");
  const [partnerAuthor, setPartnerAuthor] = useState("Tim Kurasi Mitra Pendidik OurQuiz");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/questions", { cache: "no-store" });
      const json = (await res.json()) as { success?: boolean; data?: AdminData };
      if (json.success && json.data) {
        setData(json.data);
        if (json.data.subjects.length > 0 && subjectId === 0) {
          const firstSubj = json.data.subjects[0].id;
          setSubjectId(firstSubj);
          const firstTopic = json.data.topics.find((t) => t.subjectId === firstSubj);
          if (firstTopic) setTopicId(firstTopic.id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [subjectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const subjectTopics = useMemo(
    () => data?.topics.filter((t) => t.subjectId === subjectId) ?? [],
    [data, subjectId],
  );

  const handleSubjectChange = (newSubjId: number) => {
    setSubjectId(newSubjId);
    const first = data?.topics.find((t) => t.subjectId === newSubjId);
    setTopicId(first?.id ?? 0);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId || !topicId) {
      toast.error("Pilih mata pelajaran dan topik terlebih dahulu.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          topicId,
          difficulty,
          isRemedial,
          isPremium: isInstitution ? false : isPremium,
          visibility,
          text,
          optionA,
          optionB,
          optionC,
          optionD,
          correctOption,
          explanation,
          conceptHint,
          partnerAuthor,
        }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Gagal menyimpan soal.");
        return;
      }
      toast.success("Soal kurasi baru berhasil ditambahkan ke Bank Soal!");
      setText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setExplanation("");
      setConceptHint("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleVisibility = async (id: number, next: Visibility) => {
    const res = await fetch("/api/admin/questions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, visibility: next }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      toast.success(next === "closed" ? "Soal ditutup dari publik." : "Visibilitas soal diperbarui.");
      await load();
    } else {
      toast.error(json.error || "Gagal mengubah visibilitas.");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/admin/questions?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Soal berhasil dihapus.");
      await load();
    } else {
      toast.error("Gagal menghapus soal.");
    }
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-slate-400">
        <Loader2 size={18} className="animate-spin text-cyan-400" />
        Memuat Portal Mitra Pendidik...
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-300">
          <ShieldCheck size={13} /> Portal Mitra Pendidik &amp; Admin
        </span>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
          Kurasi Bank Soal Eksklusif &amp; Metrik Platform
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Kelola soal bertingkat (Mudah, Sedang, HOTS), tandai soal Remedial Scaffolding, dan pantau
          pertumbuhan bank soal OurQuiz.
        </p>
      </div>

      {data.quota ? (
        <div className="oq-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs text-slate-300">
          <span>
            Kerjasama:{" "}
            <strong className="text-white">{data.quota.tier === "premium" ? "Premium" : data.quota.tier === "biasa" ? "Biasa" : "Tidak aktif"}</strong>
          </span>
          <span>
            Kuota soal: <strong className="text-white">{data.quota.used}</strong> /{" "}
            {data.quota.limit === null ? "tanpa batas" : data.quota.limit}
          </span>
        </div>
      ) : null}

      {/* Metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Pelajar", val: data.metrics.totalLearners, icon: Users, color: "text-cyan-300" },
          { label: "Anggota Premium", val: data.metrics.premiumLearners, icon: Crown, color: "text-amber-300" },
          { label: "Total Bank Soal", val: data.metrics.totalQuestions, icon: BookOpenCheck, color: "text-emerald-300" },
          { label: "Soal Remedial", val: data.metrics.remedialQuestions, icon: LifeBuoy, color: "text-teal-300" },
        ].map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="oq-card p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{m.label}</span>
                <Icon size={16} className={m.color} />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">{m.val}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Add Question Form */}
        <form onSubmit={handleCreate} className="oq-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Plus size={18} className="text-cyan-400" /> Tambah Soal Kurasi Baru
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Mata Pelajaran</label>
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(Number(e.target.value))}
                className="oq-input text-xs"
              >
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Topik</label>
              <select
                value={topicId}
                onChange={(e) => setTopicId(Number(e.target.value))}
                className="oq-input text-xs"
              >
                {subjectTopics.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Tingkat Kesulitan</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as "mudah" | "sedang" | "hots")}
                className="oq-input text-xs"
              >
                <option value="mudah" className="bg-slate-900">Mudah</option>
                <option value="sedang" className="bg-slate-900">Sedang</option>
                <option value="hots" className="bg-slate-900">HOTS</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Kunci Jawaban</label>
              <select
                value={correctOption}
                onChange={(e) => setCorrectOption(e.target.value as "A" | "B" | "C" | "D")}
                className="oq-input text-xs"
              >
                {(["A", "B", "C", "D"] as const).map((k) => (
                  <option key={k} value={k} className="bg-slate-900">
                    Opsi {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            {isInstitution ? (
              <label className="inline-flex items-center gap-2">
                Visibilitas
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as Visibility)}
                  className="oq-input w-auto text-xs"
                >
                  <option value="public" className="bg-slate-900">Publik</option>
                  <option value="closed" className="bg-slate-900">Tertutup (Premium)</option>
                  <option value="exclusive" className="bg-slate-900">Eksklusif via OTP (Premium)</option>
                </select>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isRemedial}
                onChange={(e) => setIsRemedial(e.target.checked)}
                className="accent-cyan-400"
              />
              Tandai sebagai Soal Remedial (Konsep Dasar)
            </label>
            {!isInstitution ? (
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className="accent-amber-400"
              />
              Konten Eksklusif Premium
            </label>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Teks Pertanyaan</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Tulis pertanyaan lengkap..."
              className="oq-input text-xs"
              required
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              value={optionA}
              onChange={(e) => setOptionA(e.target.value)}
              placeholder="Opsi A"
              className="oq-input text-xs"
              required
            />
            <input
              value={optionB}
              onChange={(e) => setOptionB(e.target.value)}
              placeholder="Opsi B"
              className="oq-input text-xs"
              required
            />
            <input
              value={optionC}
              onChange={(e) => setOptionC(e.target.value)}
              placeholder="Opsi C"
              className="oq-input text-xs"
              required
            />
            <input
              value={optionD}
              onChange={(e) => setOptionD(e.target.value)}
              placeholder="Opsi D"
              className="oq-input text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Pembahasan Mitra Pendidik
            </label>
            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              rows={2}
              placeholder="Jelaskan langkah penyelesaian..."
              className="oq-input text-xs"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={conceptHint}
              onChange={(e) => setConceptHint(e.target.value)}
              placeholder="Inti Konsep / Hint (opsional)"
              className="oq-input text-xs"
            />
            <input
              value={partnerAuthor}
              onChange={(e) => setPartnerAuthor(e.target.value)}
              placeholder="Nama Mitra Penyusun"
              className="oq-input text-xs"
              required
            />
          </div>

          <button type="submit" disabled={saving} className="oq-btn-primary w-full text-xs">
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Menyimpan...
              </>
            ) : (
              <>
                <Plus size={14} /> Simpan ke Bank Soal
              </>
            )}
          </button>
        </form>

        {/* Bank Soal List */}
        <section className="oq-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Daftar Bank Soal ({data.questions.length})</h2>
          </div>

          <div className="mt-4 max-h-[680px] space-y-3 overflow-y-auto pr-1">
            {data.questions.map((q) => (
              <article
                key={q.id}
                className="rounded-xl border border-slate-800 bg-slate-900/55 p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-cyan-300">{q.topicName}</span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 uppercase text-slate-300">
                      {q.difficulty}
                    </span>
                    {q.isRemedial ? (
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300">
                        Remedial
                      </span>
                    ) : null}
                    {q.isPremium ? (
                      <span className="rounded-full bg-purple-400/15 px-2 py-0.5 text-purple-300">
                        Premium
                      </span>
                    ) : null}
                    {q.visibility !== "public" ? (
                      <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-rose-300">
                        {q.visibility === "closed" ? "Tertutup" : "Eksklusif"}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {isInstitution ? (
                      <button
                        type="button"
                        onClick={() => void handleVisibility(q.id, q.visibility === "public" ? "closed" : "public")}
                        className="text-[11px] text-slate-400 transition hover:text-cyan-300"
                      >
                        {q.visibility === "public" ? "Tutup" : "Buka"}
                      </button>
                    ) : null}
                  <button
                    type="button"
                    onClick={() => void handleDelete(q.id)}
                    className="text-slate-500 transition hover:text-rose-400"
                    title="Hapus soal"
                  >
                    <Trash2 size={14} />
                  </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-100">{q.text}</p>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Kunci: <strong className="text-emerald-300">{q.correctOption}</strong> · Penyusun:{" "}
                  {q.partnerAuthor}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
