"use client";

import { Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type Role = "admin" | "institution_admin";

async function api<T>(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", ...init });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: T };
  return { ok: res.ok && !!json.success, error: json.error, data: json.data };
}

const post = (url: string, body: unknown) =>
  api<Record<string, unknown>>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const patch = (url: string, body: unknown) =>
  api<Record<string, unknown>>(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const dateOnly = (v: string | null) => (v ? v.slice(0, 10) : "-");

function Spinner() {
  return (
    <div className="flex items-center gap-2 py-6 text-xs text-slate-400">
      <Loader2 size={14} className="animate-spin text-cyan-400" /> Memuat...
    </div>
  );
}

/* ----------------------------- Daftar User ----------------------------- */

type UserRow = {
  id: number;
  name: string;
  email: string;
  role: string;
  institutionName: string | null;
  status: "Premium" | "Biasa";
  source: "institution" | "personal" | "none";
  expiresAt: string | null;
};

const SOURCE_LABEL = { institution: "Institusi (otomatis)", personal: "Personal (OTP)", none: "-" } as const;

export function UsersPanel({ role }: { role: Role }) {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [filter, setFilter] = useState<"all" | "Premium" | "Biasa">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    void api<UserRow[]>("/api/admin/users").then((r) => setRows(r.data ?? []));
  }, []);

  if (!rows) return <Spinner />;
  const shown = rows.filter(
    (u) =>
      (filter === "all" || u.status === filter) &&
      `${u.name} ${u.email} ${u.institutionName ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <section className="oq-card space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">Daftar User ({shown.length})</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama / email / institusi"
            className="oq-input w-56 text-xs"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="oq-input w-auto text-xs"
          >
            <option value="all" className="bg-slate-900">Semua status</option>
            <option value="Premium" className="bg-slate-900">Premium</option>
            <option value="Biasa" className="bg-slate-900">Biasa</option>
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="text-slate-500">
            <tr>
              <th className="py-2 pr-3">Nama</th>
              <th className="pr-3">Email</th>
              {role === "admin" ? <th className="pr-3">Institusi</th> : null}
              <th className="pr-3">Status</th>
              <th className="pr-3">Sumber</th>
              <th>Berlaku s/d</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id} className="border-t border-slate-800">
                <td className="py-2 pr-3 text-slate-100">{u.name}</td>
                <td className="pr-3">{u.email}</td>
                {role === "admin" ? <td className="pr-3">{u.institutionName ?? "Mandiri"}</td> : null}
                <td className="pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 ${
                      u.status === "Premium" ? "bg-amber-400/15 text-amber-300" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="pr-3">{SOURCE_LABEL[u.source]}</td>
                <td>{dateOnly(u.expiresAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 ? <p className="py-4 text-xs text-slate-500">Tidak ada user.</p> : null}
      </div>
    </section>
  );
}

/* ------------------------------- Kode OTP ------------------------------- */

type OtpRow = {
  id: number;
  codeHint: string;
  type: "premium_personal" | "institution_join" | "exclusive";
  institutionId: number | null;
  durationDays: number | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  revoked: boolean;
};
type ContractRow = {
  id: number;
  institutionId: number;
  tier: "biasa" | "premium";
  startsAt: string;
  endsAt: string | null;
  status: "active" | "cancelled";
  basePrice: number | null;
  resalePrice: number | null;
};

type InstitutionRow = {
  id: number;
  name: string;
  type: string;
  activeTier: "biasa" | "premium" | null;
  contractEndsAt: string | null;
  memberCount: number;
  contracts?: ContractRow[];
};

const OTP_LABEL = {
  premium_personal: "Premium personal",
  institution_join: "Gabung institusi",
  exclusive: "Soal eksklusif",
} as const;

export function OtpPanel({ role }: { role: Role }) {
  const [rows, setRows] = useState<OtpRow[] | null>(null);
  const [institutions, setInstitutions] = useState<InstitutionRow[]>([]);
  const [type, setType] = useState<OtpRow["type"]>(role === "admin" ? "premium_personal" : "institution_join");
  const [institutionId, setInstitutionId] = useState(0);
  const [durationDays, setDurationDays] = useState(30);
  const [maxUses, setMaxUses] = useState(1);
  const [expiresAt, setExpiresAt] = useState("");
  const [newCode, setNewCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await api<OtpRow[]>("/api/admin/otp");
    setRows(r.data ?? []);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
      if (role === "admin") {
        void api<InstitutionRow[]>("/api/admin/institutions").then((r) => {
          setInstitutions(r.data ?? []);
          if (r.data?.[0]) setInstitutionId(r.data[0].id);
        });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [load, role]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await post("/api/admin/otp", {
        type,
        institutionId: role === "admin" && type !== "premium_personal" ? institutionId : undefined,
        durationDays: type === "premium_personal" ? durationDays : undefined,
        maxUses,
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
      });
      if (!r.ok) {
        toast.error(r.error || "Gagal membuat OTP.");
        return;
      }
      setNewCode(String(r.data?.code ?? ""));
      await load();
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: number) => {
    const r = await api(`/api/admin/otp?id=${id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success("Kode OTP dicabut.");
      await load();
    } else toast.error(r.error || "Gagal mencabut kode.");
  };

  const types: OtpRow["type"][] =
    role === "admin" ? ["premium_personal", "institution_join", "exclusive"] : ["institution_join", "exclusive"];

  return (
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <form onSubmit={create} className="oq-card space-y-3 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <KeyRound size={18} className="text-cyan-400" /> Terbitkan Kode OTP
        </h2>
        <select value={type} onChange={(e) => setType(e.target.value as OtpRow["type"])} className="oq-input text-xs">
          {types.map((t) => (
            <option key={t} value={t} className="bg-slate-900">{OTP_LABEL[t]}</option>
          ))}
        </select>
        {role === "admin" && type !== "premium_personal" ? (
          <select
            value={institutionId}
            onChange={(e) => setInstitutionId(Number(e.target.value))}
            className="oq-input text-xs"
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id} className="bg-slate-900">{i.name}</option>
            ))}
          </select>
        ) : null}
        {type === "premium_personal" ? (
          <label className="block text-xs text-slate-300">
            Durasi premium (hari)
            <input type="number" min={1} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} className="oq-input mt-1 text-xs" />
          </label>
        ) : null}
        <label className="block text-xs text-slate-300">
          Maks. pemakaian (jumlah kursi)
          <input type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className="oq-input mt-1 text-xs" />
        </label>
        <label className="block text-xs text-slate-300">
          Kedaluwarsa (opsional)
          <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="oq-input mt-1 text-xs" />
        </label>
        <button type="submit" disabled={busy} className="oq-btn-primary w-full text-xs">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Buat Kode
        </button>

        {newCode ? (
          <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs">
            <p className="text-emerald-200">Salin sekarang, kode ini tidak akan ditampilkan lagi:</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="text-base font-bold text-white">{newCode}</code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(newCode);
                  toast.success("Kode disalin.");
                }}
                className="text-emerald-200 hover:text-white"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>
        ) : null}
      </form>

      <section className="oq-card p-6">
        <h2 className="text-lg font-bold text-white">Kode Diterbitkan</h2>
        {!rows ? (
          <Spinner />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Kode</th>
                  <th className="pr-3">Jenis</th>
                  <th className="pr-3">Terpakai</th>
                  <th className="pr-3">Kedaluwarsa</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="border-t border-slate-800">
                    <td className="py-2 pr-3 font-mono text-slate-100">OQ-•••••-•{o.codeHint}</td>
                    <td className="pr-3">
                      {OTP_LABEL[o.type]}
                      {o.durationDays ? ` (${o.durationDays} hr)` : ""}
                    </td>
                    <td className="pr-3">{o.usedCount}/{o.maxUses}</td>
                    <td className="pr-3">{o.revoked ? "Dicabut" : dateOnly(o.expiresAt)}</td>
                    <td>
                      {!o.revoked ? (
                        <button type="button" onClick={() => void revoke(o.id)} className="text-slate-500 hover:text-rose-400" title="Cabut">
                          <Trash2 size={14} />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? <p className="py-4 text-xs text-slate-500">Belum ada kode.</p> : null}
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------- Institusi, Kontrak & Admin Institusi -------------------- */

type AdminAccount = { id: number; name: string; email: string; institutionName: string | null };
type StaffAccount = { id: number; name: string; email: string };

const formatPrice = (v: number | null) => (v === null ? "-" : `Rp ${v.toLocaleString("id-ID")}`);

export function InstitutionsPanel() {
  const [rows, setRows] = useState<InstitutionRow[] | null>(null);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [busy, setBusy] = useState(false);

  // kontrak baru
  const [institutionId, setInstitutionId] = useState(0); // 0 = institusi baru
  const [name, setName] = useState("");
  const [instType, setInstType] = useState<"institution" | "bimbel">("institution");
  const [tier, setTier] = useState<"biasa" | "premium">("biasa");
  const [endsAt, setEndsAt] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [resalePrice, setResalePrice] = useState("");

  // ubah kontrak
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTier, setEditTier] = useState<"biasa" | "premium">("biasa");
  const [editEndsAt, setEditEndsAt] = useState("");
  const [editBasePrice, setEditBasePrice] = useState("");
  const [editResalePrice, setEditResalePrice] = useState("");

  // akun admin institusi
  const [adminInst, setAdminInst] = useState(0);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // akun admin startup OurQuiz
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  const load = useCallback(async () => {
    const [i, a, s] = await Promise.all([
      api<InstitutionRow[]>("/api/admin/institutions"),
      api<AdminAccount[]>("/api/admin/institution-admins"),
      api<StaffAccount[]>("/api/admin/staff"),
    ]);
    setRows(i.data ?? []);
    setAdmins(a.data ?? []);
    setStaff(s.data ?? []);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const saveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await post("/api/admin/institutions", {
        institutionId: institutionId || undefined,
        name: institutionId ? undefined : name,
        type: instType,
        tier,
        endsAt: endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : null,
        basePrice: basePrice ? Number(basePrice) : null,
        resalePrice: resalePrice ? Number(resalePrice) : null,
      });
      if (!r.ok) {
        toast.error(r.error || "Gagal menyimpan kontrak.");
        return;
      }
      toast.success("Kontrak tersimpan.");
      setName("");
      setInstitutionId(0);
      setEndsAt("");
      setBasePrice("");
      setResalePrice("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const startEditContract = (c: ContractRow) => {
    setEditingId(c.id);
    setEditTier(c.tier);
    setEditEndsAt(c.endsAt ? c.endsAt.slice(0, 10) : "");
    setEditBasePrice(c.basePrice === null ? "" : String(c.basePrice));
    setEditResalePrice(c.resalePrice === null ? "" : String(c.resalePrice));
  };

  const updateContract = async (id: number) => {
    setBusy(true);
    try {
      const r = await patch("/api/admin/contracts", {
        id,
        tier: editTier,
        endsAt: editEndsAt ? new Date(`${editEndsAt}T23:59:59`).toISOString() : null,
        basePrice: editBasePrice ? Number(editBasePrice) : null,
        resalePrice: editResalePrice ? Number(editResalePrice) : null,
      });
      if (!r.ok) {
        toast.error(r.error || "Gagal mengubah kontrak.");
        return;
      }
      toast.success("Kontrak diperbarui.");
      setEditingId(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const setContractStatus = async (id: number, status: "active" | "cancelled") => {
    setBusy(true);
    try {
      const r = await patch("/api/admin/contracts", { id, status });
      if (!r.ok) {
        toast.error(r.error || "Gagal mengubah status kontrak.");
        return;
      }
      toast.success(status === "cancelled" ? "Kontrak dibatalkan." : "Kontrak diaktifkan kembali.");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminInst) {
      toast.error("Pilih institusi.");
      return;
    }
    setBusy(true);
    try {
      const r = await post("/api/admin/institution-admins", {
        institutionId: adminInst,
        name: adminName,
        email: adminEmail,
        password: adminPassword,
      });
      if (!r.ok) {
        toast.error(r.error || "Gagal membuat akun.");
        return;
      }
      toast.success("Akun admin institusi dibuat.");
      setAdminName("");
      setAdminEmail("");
      setAdminPassword("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await post("/api/admin/staff", {
        name: staffName,
        email: staffEmail,
        password: staffPassword,
      });
      if (!r.ok) {
        toast.error(r.error || "Gagal membuat admin OurQuiz.");
        return;
      }
      toast.success("Akun Admin OurQuiz dibuat.");
      setStaffName("");
      setStaffEmail("");
      setStaffPassword("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!rows) return <Spinner />;

  const allContracts = rows.flatMap((inst) =>
    (inst.contracts ?? []).map((c) => ({ ...c, institutionName: inst.name })),
  );
  const nowIso = new Date().toISOString();

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveContract} className="oq-card space-y-3 p-6">
          <h2 className="text-lg font-bold text-white">Kontrak Kerjasama</h2>
          <select value={institutionId} onChange={(e) => setInstitutionId(Number(e.target.value))} className="oq-input text-xs">
            <option value={0} className="bg-slate-900">+ Institusi baru</option>
            {rows.map((i) => (
              <option key={i.id} value={i.id} className="bg-slate-900">Tambah kontrak: {i.name}</option>
            ))}
          </select>
          {!institutionId ? (
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama institusi / bimbel" required className="oq-input text-xs" />
              <select value={instType} onChange={(e) => setInstType(e.target.value as typeof instType)} className="oq-input w-auto text-xs">
                <option value="institution" className="bg-slate-900">Institusi</option>
                <option value="bimbel" className="bg-slate-900">Bimbel</option>
              </select>
            </div>
          ) : null}
          <select value={tier} onChange={(e) => setTier(e.target.value as typeof tier)} className="oq-input text-xs">
            <option value="biasa" className="bg-slate-900">Biasa (maks. 1.000 soal)</option>
            <option value="premium" className="bg-slate-900">Premium (soal tanpa batas, murid otomatis Premium)</option>
          </select>
          <label className="block text-xs text-slate-300">
            Berakhir pada (kosong = tanpa batas)
            <input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="oq-input mt-1 text-xs" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min={0} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} placeholder="Harga dasar / murid" className="oq-input text-xs" />
            <input type="number" min={0} value={resalePrice} onChange={(e) => setResalePrice(e.target.value)} placeholder="Harga jual bimbel" className="oq-input text-xs" />
          </div>
          <button type="submit" disabled={busy} className="oq-btn-primary w-full text-xs">Simpan Kontrak</button>
        </form>

        <form onSubmit={createAdmin} className="oq-card space-y-3 p-6">
          <h2 className="text-lg font-bold text-white">Akun Admin Institusi</h2>
          <select value={adminInst} onChange={(e) => setAdminInst(Number(e.target.value))} className="oq-input text-xs">
            <option value={0} className="bg-slate-900">Pilih institusi...</option>
            {rows.map((i) => (
              <option key={i.id} value={i.id} className="bg-slate-900">{i.name}</option>
            ))}
          </select>
          <input value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Nama" required className="oq-input text-xs" />
          <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Email" required className="oq-input text-xs" />
          <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Kata sandi (min. 8 karakter)" required minLength={8} className="oq-input text-xs" />
          <button type="submit" disabled={busy} className="oq-btn-primary w-full text-xs">Buat Akun</button>
          <ul className="space-y-1 pt-2 text-xs text-slate-400">
            {admins.map((a) => (
              <li key={a.id}>
                {a.name} · {a.email} · <span className="text-slate-300">{a.institutionName}</span>
              </li>
            ))}
          </ul>
        </form>
      </div>

      <section className="oq-card p-6">
        <h2 className="text-lg font-bold text-white">Institusi ({rows.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2 pr-3">Nama</th>
                <th className="pr-3">Jenis</th>
                <th className="pr-3">Kontrak aktif</th>
                <th className="pr-3">Berakhir</th>
                <th>Anggota</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id} className="border-t border-slate-800">
                  <td className="py-2 pr-3 text-slate-100">{i.name}</td>
                  <td className="pr-3">{i.type === "bimbel" ? "Bimbel" : "Institusi"}</td>
                  <td className="pr-3">{i.activeTier ? (i.activeTier === "premium" ? "Premium" : "Biasa") : "Tidak aktif"}</td>
                  <td className="pr-3">{dateOnly(i.contractEndsAt)}</td>
                  <td>{i.memberCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="oq-card p-6">
        <h2 className="text-lg font-bold text-white">Daftar Kontrak ({allContracts.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2 pr-3">Institusi</th>
                <th className="pr-3">Paket</th>
                <th className="pr-3">Status</th>
                <th className="pr-3">Berakhir</th>
                <th className="pr-3">Harga dasar</th>
                <th className="pr-3">Harga jual</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {allContracts.map((c) => {
                const expired = c.status === "active" && Boolean(c.endsAt && c.endsAt < nowIso);
                const isEditing = editingId === c.id;
                return (
                  <tr key={c.id} className="border-t border-slate-800 align-top">
                    <td className="py-2.5 pr-3 text-slate-100">{c.institutionName}</td>
                    <td className="py-2.5 pr-3">
                      {isEditing ? (
                        <select
                          value={editTier}
                          onChange={(e) => setEditTier(e.target.value as "biasa" | "premium")}
                          className="oq-input w-auto text-xs"
                        >
                          <option value="biasa" className="bg-slate-900">Biasa</option>
                          <option value="premium" className="bg-slate-900">Premium</option>
                        </select>
                      ) : c.tier === "premium" ? (
                        "Premium"
                      ) : (
                        "Biasa"
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          c.status === "cancelled"
                            ? "bg-rose-400/15 text-rose-300"
                            : expired
                              ? "bg-slate-800 text-slate-400"
                              : "bg-emerald-400/15 text-emerald-300"
                        }`}
                      >
                        {c.status === "cancelled" ? "Dibatalkan" : expired ? "Kedaluwarsa" : "Aktif"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      {isEditing ? (
                        <input
                          type="date"
                          value={editEndsAt}
                          onChange={(e) => setEditEndsAt(e.target.value)}
                          className="oq-input w-auto text-xs"
                        />
                      ) : (
                        dateOnly(c.endsAt)
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editBasePrice}
                          onChange={(e) => setEditBasePrice(e.target.value)}
                          placeholder="Kosong"
                          className="oq-input w-28 text-xs"
                        />
                      ) : (
                        formatPrice(c.basePrice)
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editResalePrice}
                          onChange={(e) => setEditResalePrice(e.target.value)}
                          placeholder="Kosong"
                          className="oq-input w-28 text-xs"
                        />
                      ) : (
                        formatPrice(c.resalePrice)
                      )}
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void updateContract(c.id)}
                              className="text-emerald-300 hover:underline"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setEditingId(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              Tutup
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => startEditContract(c)}
                              className="text-cyan-300 hover:underline"
                            >
                              Ubah
                            </button>
                            {c.status === "active" ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void setContractStatus(c.id, "cancelled")}
                                className="text-rose-300 hover:underline"
                              >
                                Batalkan
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void setContractStatus(c.id, "active")}
                                className="text-emerald-300 hover:underline"
                              >
                                Aktifkan
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {allContracts.length === 0 ? <p className="py-4 text-xs text-slate-500">Belum ada kontrak.</p> : null}
        </div>
      </section>

      <form onSubmit={createStaff} className="oq-card space-y-3 p-6">
        <h2 className="text-lg font-bold text-white">Akun Admin OurQuiz (Startup)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Nama" required className="oq-input text-xs" />
          <input type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="Email" required className="oq-input text-xs" />
          <input type="password" value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)} placeholder="Kata sandi (min. 8 karakter)" required minLength={8} className="oq-input text-xs" />
        </div>
        <button type="submit" disabled={busy} className="oq-btn-primary text-xs">Tambah Admin OurQuiz</button>
        <ul className="space-y-1 pt-2 text-xs text-slate-400">
          {staff.map((s) => (
            <li key={s.id}>
              {s.name} · {s.email}
            </li>
          ))}
        </ul>
      </form>
    </div>
  );
}
