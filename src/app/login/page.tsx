"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  useEffect(() => {
    void fetch("/api/auth/setup-admin", { cache: "no-store" })
      .then((res) => res.json())
      .then((json: { success?: boolean; data?: { needsSetup?: boolean } }) => {
        if (json.success && json.data?.needsSetup) {
          setNeedsAdminSetup(true);
        }
      })
      .catch(() => undefined);
  }, []);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        data?: { role: "student" | "admin" | "institution_admin"; name: string };
      };
      if (!res.ok || !json.success || !json.data) {
        setError(json.error || "Email atau kata sandi tidak sesuai.");
        return;
      }
      toast.success(`Selamat datang kembali, ${json.data.name}!`);
      router.push(json.data.role === "admin" || json.data.role === "institution_admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server OurQuiz.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <OurQuizBrand href="/" className="mb-8" />

      <div className="oq-card w-full max-w-md p-6 sm:p-8 fade-in">
        <h1 className="text-2xl font-bold text-white">Masuk ke OurQuiz</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Lanjutkan progres belajarmu, lihat laporan proaktif, dan mulai latihan adaptif.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="oq-input"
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
                <Loader2 size={16} className="animate-spin" /> Memeriksa...
              </>
            ) : (
              <>
                Masuk <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="mt-6 border-t border-slate-800 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Akses Cepat Demo Presentasi
          </p>
          <div className="mt-3 grid gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => void performLogin("nadia@ourquiz.id", "ourquiz123")}
              className="oq-btn-secondary w-full justify-between text-left text-xs"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles size={15} className="text-cyan-400" />
                <span>
                  <strong className="text-slate-100">Demo Pelajar</strong> (Nadia · Riwayat terisi)
                </span>
              </span>
              <ArrowRight size={14} className="text-cyan-400" />
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void performLogin("admin@ourquiz.id", "ourquiz123")}
              className="oq-btn-secondary w-full justify-between text-left text-xs"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck size={15} className="text-teal-400" />
                <span>
                  <strong className="text-slate-100">Demo Mitra Pendidik / Admin</strong>
                </span>
              </span>
              <ArrowRight size={14} className="text-teal-400" />
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-cyan-300 hover:underline">
            Daftar gratis di sini
          </Link>
        </p>

        {needsAdminSetup ? (
          <div className="mt-4 rounded-xl border border-teal-400/30 bg-teal-400/10 p-3 text-center text-xs text-teal-200">
            Belum ada akun Admin OurQuiz.{" "}
            <Link href="/setup-admin" className="font-semibold text-white underline">
              Buat Admin Pertama
            </Link>
          </div>
        ) : null}
      </div>
    </main>
  );
}
