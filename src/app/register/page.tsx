"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";

const TARGET_OPTIONS = [
  "UTBK-SNBT 2026",
  "Olimpiade Sains (OSN)",
  "Evaluasi Perkuliahan TI",
  "Latihan Mandiri Umum",
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetExam, setTargetExam] = useState(TARGET_OPTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, targetExam }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal mendaftar akun.");
        return;
      }
      toast.success("Akun berhasil dibuat! Selamat belajar di OurQuiz.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server OurQuiz.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <OurQuizBrand href="/" className="mb-8" />

      <div className="oq-card w-full max-w-md p-6 sm:p-8 fade-in">
        <h1 className="text-2xl font-bold text-white">Buat Akun OurQuiz</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Simpan progres belajarmu, dapatkan rekomendasi topik otomatis, dan latih kemampuan secara bertingkat.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Nama Lengkap
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Azriel Permana"
              className="oq-input"
              required
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="oq-input"
              required
            />
          </div>
          <div>
            <label htmlFor="target" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Target Belajar Utama
            </label>
            <select
              id="target"
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value)}
              className="oq-input"
            >
              {TARGET_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-slate-900 text-slate-100">
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="oq-input"
              minLength={6}
              required
            />
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          <button type="submit" disabled={loading} className="oq-btn-primary w-full">
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Mendaftarkan...
              </>
            ) : (
              <>
                Mulai Belajar Gratis <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-cyan-300 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
