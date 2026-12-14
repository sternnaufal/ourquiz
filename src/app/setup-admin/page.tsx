import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { SetupAdminForm } from "@/components/auth/setup-admin-form";
import { OurQuizBrand } from "@/components/brand/ourquiz-brand";
import { db, users } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SetupAdminPage() {
  const [existingAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"))
    .limit(1);

  if (existingAdmin) {
    redirect("/login");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <OurQuizBrand href="/" className="mb-8" />

      <div className="oq-card w-full max-w-md p-6 sm:p-8 fade-in">
        <span className="inline-flex items-center rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-300">
          Setup Awal Platform
        </span>
        <h1 className="mt-3 text-2xl font-bold text-white">Buat Admin OurQuiz Pertama</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Halaman ini hanya tersedia sekali saat belum ada akun Admin Startup di database.
        </p>

        <SetupAdminForm />
      </div>
    </main>
  );
}
