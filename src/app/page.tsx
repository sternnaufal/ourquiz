import Link from "next/link";
import {
  ArrowRight,
  Award,
  BellRing,
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  Crown,
  GraduationCap,
  Layers,
  LifeBuoy,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";
import { getCurrentUser } from "@/lib/auth/session";

const PILLARS = [
  {
    icon: BrainCircuit,
    badge: "01 · GRE/GMAT-Style",
    title: "Mesin Adaptive Learning Real-Time",
    description:
      "Tingkat kesulitan soal (Mudah, Sedang, HOTS) menyesuaikan jawabanmu secara dinamis. Tidak bosan karena terlalu mudah, dan tidak burnout karena terlalu sulit.",
  },
  {
    icon: LifeBuoy,
    badge: "02 · Scaffolding Loop",
    title: "Remedial System Tanpa Menghakimi",
    description:
      "Saat gagal berulang pada satu topik, sistem menyisipkan soal konsep dasar dan petunjuk terarah hingga fundamentalmu kuat sebelum naik level lagi.",
  },
  {
    icon: BellRing,
    badge: "03 · Diagnosis Mikro",
    title: "Proactive Overview Report",
    description:
      "Laporan progres otomatis menampilkan topik yang meningkat dan yang melambat, lengkap dengan tombol 1-klik untuk 5 soal pemanasan terarah.",
  },
  {
    icon: Award,
    badge: "04 · Kurasi Mitra",
    title: "Konten Eksklusif Mitra Pendidik",
    description:
      "Bukan hasil scraping internet. Setiap soal dan pembahasan disusun orisinal bersama guru berprestasi, dosen, dan tutor UTBK/Olimpiade.",
  },
];

const SEGMENTS = [
  { label: "Mahasiswa", desc: "Latihan & evaluasi mata kuliah (Algoritma, Kalkulus, dll.)" },
  { label: "Pejuang UTBK-SNBT", desc: "Penalaran Kuantitatif, Aljabar, Geometri & TPS adaptif" },
  { label: "Peserta Olimpiade", desc: "Tantangan soal HOTS bertingkat dengan pembahasan mendalam" },
  { label: "Pengajar & Institusi", desc: "Kurasi bank soal berlisensi dan pantau perkembangan peserta" },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#070b14]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <OurQuizBrand href="/" />
          <div className="flex items-center gap-2.5 sm:gap-3">
            {user ? (
              <Link
                href={user.role === "admin" || user.role === "institution_admin" ? "/admin" : "/dashboard"}
                className="oq-btn-primary text-sm"
              >
                {user.role === "admin" || user.role === "institution_admin" ? "Buka Portal Mitra" : "Buka Dashboard"}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="oq-btn-secondary text-sm">
                  Masuk
                </Link>
                <Link href="/register" className="oq-btn-primary text-sm">
                  Daftar Gratis
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="fade-in">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
                <Sparkles size={14} />
                Tutor Privat 1-on-1 dalam Skala Web App
              </div>
              <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Latihan soal yang{" "}
                <span className="bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300 bg-clip-text text-transparent">
                  beradaptasi
                </span>{" "}
                dengan kemampuanmu.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                Pilih mata pelajaran, topik, dan level kesulitanmu sendiri. Mesin adaptif OurQuiz
                mengatur soal secara <em>real-time</em>, mendeteksi kelemahan konsep dengan{" "}
                <strong className="text-slate-100">Remedial System</strong>, dan mengirim{" "}
                <strong className="text-slate-100">Proactive Report</strong> langsung ke dashboardmu.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link href={user ? "/bank-soal" : "/register"} className="oq-btn-primary px-6 py-3">
                  Mulai Latihan Adaptif
                  <ArrowRight size={16} />
                </Link>
                <Link href={user ? "/dashboard" : "/login"} className="oq-btn-secondary px-5 py-3">
                  Coba Akun Demo
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-cyan-400" /> Mudah · Sedang · HOTS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-cyan-400" /> Pembahasan Mitra Pendidik
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-cyan-400" /> Akses Mobile &amp; Desktop
                </span>
              </div>
            </div>

            {/* Interactive-Style Preview Card */}
            <div className="oq-card relative overflow-hidden p-6 shadow-2xl shadow-cyan-950/30">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                    Proactive Overview Report
                  </p>
                  <h2 className="mt-0.5 text-base font-bold text-white">
                    Diagnosis Mikro Belajar Kamu
                  </h2>
                </div>
                <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 text-[11px] font-semibold text-teal-300">
                  Live Engine
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] p-4">
                <div className="flex items-start gap-3">
                  <BellRing size={18} className="mt-0.5 shrink-0 text-cyan-300" />
                  <p className="text-xs leading-5 text-slate-200">
                    &ldquo;Akurasi <strong>Aljabar Dasar</strong> Anda naik <strong>+25%</strong>,
                    tetapi kecepatan menjawab <strong>Geometri</strong> menurun. Mulai 5 soal
                    pemanasan Geometri sekarang.&rdquo;
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3.5">
                {[
                  { topic: "Aljabar Dasar", pct: 82, level: "SEDANG → HOTS", color: "from-cyan-400 to-teal-400" },
                  { topic: "Geometri", pct: 55, level: "REMEDIAL SIAP", color: "from-amber-400 to-orange-400" },
                  { topic: "Logika Kuantitatif", pct: 90, level: "SIAP HOTS", color: "from-emerald-400 to-teal-400" },
                ].map((item) => (
                  <div key={item.topic} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-100">{item.topic}</span>
                      <span className="font-semibold text-cyan-300">
                        {item.pct}% · {item.level}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4 Core Value Propositions */}
        <section className="border-t border-slate-800/70 bg-slate-950/35 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Keunggulan Utama OurQuiz
              </p>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Dirancang untuk menaikkan penguasaan materi, bukan sekadar kumpulan soal statis.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="oq-card flex flex-col p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/12 text-cyan-300">
                        <Icon size={20} />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">{item.badge}</span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Adaptive Rule Summary & Segments */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Adaptive Engine Rules */}
            <div className="oq-card p-6">
              <div className="flex items-center gap-2.5 text-cyan-300">
                <TrendingUp size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Algoritma Adaptive Learning
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-white">
                Aturan Naik &amp; Turun Tingkat Kesulitan Otomatis
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                Mengadopsi standar evaluasi dinamis setara GRE/GMAT agar kurva belajarmu selalu di titik tantangan optimal.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Kenaikan Level
                  </p>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                    <li>
                      <strong className="text-white">Mudah → Sedang:</strong> 5 soal Mudah, rata-rata 75–100%
                    </li>
                    <li>
                      <strong className="text-white">Sedang → HOTS:</strong> 8 soal Sedang, rata-rata 85–100%
                    </li>
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Penyesuaian &amp; Remedial
                  </p>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                    <li>
                      <strong className="text-white">Sedang → Mudah:</strong> 8 soal Sedang, rata-rata ≤ 40%
                    </li>
                    <li>
                      <strong className="text-white">HOTS → Sedang:</strong> 5 soal HOTS, rata-rata ≤ 60%
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Target Segments */}
            <div className="oq-card p-6">
              <div className="flex items-center gap-2.5 text-teal-300">
                <GraduationCap size={18} />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Untuk Siapa OurQuiz?
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-white">
                Satu platform untuk semua jenjang latihan akademik
              </h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {SEGMENTS.map((seg) => (
                  <div
                    key={seg.label}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
                  >
                    <p className="text-sm font-bold text-slate-100">{seg.label}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">{seg.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="oq-card relative overflow-hidden p-8 sm:p-10">
            <div className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Crown size={15} /> Ekosistem Gratis &amp; Premium Membership
                </div>
                <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Siap merasakan pengalaman belajar adaptif?
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Coba langsung dengan akun demo pelajar atau daftar gratis dalam 10 detik untuk
                  membuka Bank Soal Adaptif, Remedial Loop, dan Dashboard Progres.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="oq-btn-primary">
                  <BookOpenCheck size={16} />
                  Coba Demo Sekarang
                </Link>
                <Link href="/register" className="oq-btn-secondary">
                  <Layers size={16} />
                  Buat Akun Baru
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/70 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 OurQuiz · Platform Bank Soal Adaptif (Kewirausahaan TI — Vokasi UB)</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-cyan-300">
              Masuk Pelajar
            </Link>
            <Link href="/login?role=admin" className="hover:text-cyan-300">
              Portal Mitra Pendidik
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
