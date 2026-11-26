import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-12 text-center">
      <OurQuizBrand href="/" className="mb-8" />
      <div className="oq-card max-w-md p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
          <Compass size={24} />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-slate-50">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate-400">
          Tautan yang kamu buka tidak tersedia atau sudah dipindahkan. Kembali ke beranda atau lanjutkan latihanmu di dashboard.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard" className="oq-btn-primary">
            Ke Dashboard
          </Link>
          <Link href="/" className="oq-btn-secondary">
            <ArrowLeft size={16} />
            Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
