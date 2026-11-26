"use client";

import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Crown,
  Loader2,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function PremiumClient({ currentPlan }: { currentPlan: "free" | "premium" }) {
  const router = useRouter();
  const [plan, setPlan] = useState<"free" | "premium">(currentPlan);
  const [saving, setSaving] = useState(false);

  const switchPlan = async (target: "free" | "premium") => {
    setSaving(true);
    try {
      const res = await fetch("/api/membership/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: target }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Gagal mengubah paket.");
        return;
      }
      setPlan(target);
      toast.success(
        target === "premium"
          ? "Selamat! Paket Premium Demo aktif. Semua bank soal eksklusif kini terbuka."
          : "Berhasil beralih kembali ke paket Gratis.",
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 fade-in">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
          <Crown size={13} /> Premium Membership Ecosystem
        </span>
        <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          Tingkatkan Persiapanmu dengan Ekosistem OurQuiz Premium
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Bukan sekadar membuka soal terkunci, tetapi menghadirkan akses eksklusif mitra pendidik,
          Mega Try-Out nasional, hingga benefit komunitas belajar.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Free */}
        <article className="oq-card flex flex-col justify-between p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Gratis</p>
            <h2 className="mt-2 text-3xl font-bold text-white">Rp 0</h2>
            <p className="mt-1 text-xs text-slate-400">Cocok untuk mencoba sistem adaptif</p>

            <ul className="mt-6 space-y-3 text-sm text-slate-300">
              {[
                "Akses bank soal dasar (UTBK, TI, Fisika)",
                "Mesin Adaptive Learning (Mudah–Sedang–HOTS)",
                "Remedial System (Scaffolding Loop)",
                "Dashboard Progres & Laporan Proaktif",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-cyan-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={saving || plan === "free"}
            onClick={() => void switchPlan("free")}
            className="oq-btn-secondary mt-8 w-full text-xs"
          >
            {plan === "free" ? "Paket Aktif Saat Ini" : "Kembali ke Gratis"}
          </button>
        </article>

        {/* Premium */}
        <article className="oq-card relative flex flex-col justify-between border-cyan-400/50 bg-gradient-to-b from-cyan-400/[0.08] to-[#10182b] p-6 shadow-xl shadow-cyan-950/40">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Premium Pelajar
              </p>
              <span className="rounded-full bg-cyan-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-950">
                Paling Populer
              </span>
            </div>
            <h2 className="mt-2 text-3xl font-bold text-white">
              Rp 49.000 <span className="text-sm font-normal text-slate-400">/ bulan</span>
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Akses penuh konten eksklusif &amp; komunitas
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-200">
              {[
                "Akses tak terbatas ke seluruh Bank Soal Eksklusif Mitra",
                "Soal HOTS & TPS terkalibrasi standar ujian terbaru",
                "Prioritas (early access) event simulasi Mega Try-Out",
                "Diskon khusus merchandise fisik & apparel OurQuiz",
                "Diagnosis mikro kecepatan & akurasi tanpa batas",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Sparkles size={16} className="mt-0.5 shrink-0 text-cyan-300" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={saving || plan === "premium"}
            onClick={() => void switchPlan("premium")}
            className="oq-btn-primary mt-8 w-full text-xs"
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Memproses...
              </>
            ) : plan === "premium" ? (
              "Premium Sudah Aktif"
            ) : (
              "Aktifkan Uji Coba Premium (Demo)"
            )}
          </button>
        </article>

        {/* B2B Institution */}
        <article className="oq-card flex flex-col justify-between p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Institusi &amp; Bimbel (B2B)
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">Lisensi Khusus</h2>
            <p className="mt-1 text-xs text-slate-400">
              Untuk sekolah, universitas, dan bimbingan belajar
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-300">
              {[
                "Lisensi database bank soal orisinal berhak cipta",
                "Portal Mitra Pendidik untuk kurasi soal internal",
                "Analitik progres kelas & deteksi siswa butuh remedial",
                "Dukungan integrasi & pendampingan operasional",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Building2 size={16} className="mt-0.5 shrink-0 text-teal-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() =>
              toast.info("Hubungi tim kemitraan OurQuiz di partnership@ourquiz.id untuk demo B2B.")
            }
            className="oq-btn-secondary mt-8 w-full text-xs"
          >
            Hubungi Tim Kemitraan
          </button>
        </article>
      </div>

      {/* Community Ecosystem Perks (PDF 6.2) */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="oq-card flex items-start gap-4 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/12 text-cyan-300">
            <CalendarCheck size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Early Access Mega Try-Out Nasional</h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Anggota Premium mendapatkan kursi prioritas pada event simulasi ujian kampus/UTBK
              berskala besar lengkap dengan pemeringkatan nasional.
            </p>
          </div>
        </div>
        <div className="oq-card flex items-start gap-4 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/12 text-teal-300">
            <ShoppingBag size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Diskon Merchandise Komunitas OurQuiz</h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Nikmati potongan harga khusus untuk alat tulis belajar, notebook catatan konsep, dan
              apparel resmi komunitas pelajar OurQuiz.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
