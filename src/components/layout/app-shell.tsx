"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Crown,
  Flame,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { OurQuizBrand } from "@/components/brand/ourquiz-brand";
import type { SessionUser } from "@/lib/auth/session";

const STUDENT_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/bank-soal", label: "Bank Soal", icon: BookOpen },
  { href: "/history", label: "Riwayat", icon: History },
  { href: "/premium", label: "Premium", icon: Crown },
];

const MITRA_NAV_ITEMS = [
  { href: "/admin", label: "Portal Mitra", icon: ShieldCheck },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Berhasil keluar dari akun.");
    router.push("/login");
    router.refresh();
  };

  const isMitra = user.role === "admin" || user.role === "institution_admin";
  const links = isMitra ? MITRA_NAV_ITEMS : STUDENT_NAV_ITEMS;
  const homeHref = isMitra ? "/admin" : "/dashboard";
  const roleLabel =
    user.role === "admin"
      ? "Admin OurQuiz"
      : user.role === "institution_admin"
        ? user.institutionName
          ? `Admin ${user.institutionName}`
          : "Admin Mitra"
        : user.plan === "premium"
          ? "Premium"
          : "Gratis";

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b14]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <OurQuizBrand compact href={homeHref} />

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/30"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Profile & Actions */}
          <div className="hidden items-center gap-3 md:flex">
            {!isMitra ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                <Flame size={14} />
                {user.streakDays} hari
              </div>
            ) : null}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-teal-500 text-xs font-bold text-slate-950">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-slate-100">{user.name}</p>
                <p className="text-[10px] uppercase tracking-wider text-cyan-400">
                  {roleLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
              title="Keluar"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 text-slate-200 md:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="border-t border-slate-800 bg-[#0a101d] px-4 py-4 md:hidden">
            <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-semibold text-slate-100">{user.name}</p>
                <p className="text-xs text-slate-400">
                  {isMitra
                    ? roleLabel
                    : `${user.plan === "premium" ? "Anggota Premium" : "Akun Gratis"} · Streak ${user.streakDays} hari`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300"
              >
                <LogOut size={13} /> Keluar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {links.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-cyan-400/15 text-cyan-300 ring-1 ring-cyan-400/30"
                        : "bg-slate-900/60 text-slate-300"
                    }`}
                  >
                    <Icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
