"use client";

import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function SetupAdminForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/setup-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        setError(json.error || "Gagal membuat akun Admin OurQuiz.");
        return;
      }
      toast.success("Admin OurQuiz pertama berhasil dibuat!");
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server OurQuiz.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="setup-name" className="mb-1.5 block text-xs font-semibold text-slate-300">
          Nama Lengkap
        </label>
        <input
          id="setup-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Admin Startup OurQuiz"
          className="oq-input"
          minLength={2}
          required
        />
      </div>
      <div>
        <label htmlFor="setup-email" className="mb-1.5 block text-xs font-semibold text-slate-300">
          Email Admin
        </label>
        <input
          id="setup-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@ourquiz.id"
          className="oq-input"
          required
        />
      </div>
      <div>
        <label htmlFor="setup-password" className="mb-1.5 block text-xs font-semibold text-slate-300">
          Kata Sandi (min. 8 karakter)
        </label>
        <input
          id="setup-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 8 karakter"
          className="oq-input"
          minLength={8}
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
            <Loader2 size={16} className="animate-spin" /> Membuat Admin...
          </>
        ) : (
          <>
            <ShieldCheck size={16} /> Buat Admin OurQuiz Pertama <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}
