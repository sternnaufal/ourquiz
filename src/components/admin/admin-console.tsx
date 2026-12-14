"use client";

import { useState } from "react";

import { InstitutionsPanel, OtpPanel, UsersPanel } from "./admin-panels";
import { MitraPortalClient } from "./mitra-portal";

type Role = "admin" | "institution_admin";
type Tab = "soal" | "user" | "otp" | "institusi";

export function AdminConsole({ role }: { role: Role }) {
  const [tab, setTab] = useState<Tab>("soal");

  const tabs: { id: Tab; label: string }[] = [
    { id: "soal", label: "Bank Soal" },
    { id: "user", label: "Daftar User" },
    { id: "otp", label: "Kode OTP" },
    ...(role === "admin" ? [{ id: "institusi" as const, label: "Institusi & Kontrak" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === t.id ? "bg-cyan-400/15 text-cyan-300" : "text-slate-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "soal" ? <MitraPortalClient role={role} /> : null}
      {tab === "user" ? <UsersPanel role={role} /> : null}
      {tab === "otp" ? <OtpPanel role={role} /> : null}
      {tab === "institusi" && role === "admin" ? <InstitutionsPanel /> : null}
    </div>
  );
}
