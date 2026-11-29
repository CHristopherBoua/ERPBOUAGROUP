"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, XCircle, Database, Gauge, Users, Globe, AlertTriangle, Search } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/cn";

type Traffic = {
  resume: { requetes: number; utilisateurs: number; ips: number; latenceMoy: number; latenceP95: number; erreurs: number; erreurs5xx: number; volume: number };
  serie: { periode: string; requetes: number; erreurs4xx: number; erreurs5xx: number; latenceMoy: number }[];
  topRoutes: { method: string; route: string; n: number; latence: number }[];
  lentes: { method: string; route: string; latence: number; n: number }[];
  codes: { status: number; n: number }[];
  topIps: { ip: string; n: number; refus: number }[];
  topUtilisateurs: { utilisateur: string | null; n: number }[];
};
type Health = {
  checks: Record<string, { ok: boolean; detail: string }>;
  systeme: Record<string, string | number>;
  tables: { nom: string; lignes: number; taille: number }[];
};
type AuditRow = { id: number; createdAt: string; utilisateur: string | null; action: string; module: string | null; description: string; ip: string | null };
type ReqRow = { id: number; createdAt: string; method: string; path: string; status: number; durationMs: number; ip: string; userId: number | null };
type SysRow = { date: string | null; niveau: string; message: string };

const octets = (o: number) => (o > 1048576 ? `${(o / 1048576).toFixed(1)} Mo` : `${(o / 1024).toFixed(0)} Ko`);
const TABS = [
  { value: "trafic", label: "Trafic API" },
  { value: "journaux", label: "Journaux & audit" },
  { value: "sante", label: "Santé du système" },
];

function TraficTab() {
  const [heures, setHeures] = useState("24");
  const { data } = useApi<Traffic>("monitoring/trafic", { heures });
  const r = data?.resume;
  const cards = [
    { l: "Requêtes", v: r?.requetes.toLocaleString("fr-FR"), I: Activity },
    { l: "Utilisateurs actifs", v: r?.utilisateurs, I: Users },
    { l: "Adresses IP", v: r?.ips, I: Globe },
    { l: "Latence moy. / p95", v: r ? `${r.latenceMoy} / ${r.latenceP95} ms` : undefined, I: Gauge },
    { l: "Erreurs (4xx+5xx)", v: r?.erreurs, I: AlertTriangle },
    { l: "Erreurs serveur 5xx", v: r?.erreurs5xx, I: XCircle },
    { l: "Volume transféré", v: r ? octets(r.volume) : undefined, I: Database },
  ];
  return (
    <div className="space-y-4">
      <FilterSelect value={heures} onChange={setHeures} options={[
        { value: "1", label: "Dernière heure" }, { value: "24", label: "24 heures" }, { value: "168", label: "7 jours" }, { value: "720", label: "30 jours" },
      ]} />
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {cards.map((c) => (
          <div key={c.l} className="bg-white rounded-xl border border-[color:var(--color-border)] p-3">
            <c.I size={16} className="text-[color:var(--color-primary)] mb-1" />
            <p className="text-lg font-bold">{c.v ?? "—"}</p>
            <p className="text-[11px] text-[color:var(--color-muted)]">{c.l}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
        <p className="text-sm font-semibold mb-3">Trafic et erreurs</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.serie ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="periode" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.slice(heures === "168" || heures === "720" ? 5 : 11)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="requetes" name="Requêtes" stroke="#DC5E13" fill="#DC5E13" fillOpacity={0.15} />
              <Area type="monotone" dataKey="erreurs4xx" name="Erreurs 4xx" stroke="#D4A017" fill="#D4A017" fillOpacity={0.2} />
              <Area type="monotone" dataKey="erreurs5xx" name="Erreurs 5xx" stroke="#C62828" fill="#C62828" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
          <p className="text-sm font-semibold mb-3">Latence moyenne (ms)</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.serie ?? []}>
                <XAxis dataKey="periode" hide />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="latenceMoy" name="Latence" fill="#1565C0" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
          <p className="text-sm font-semibold mb-3">Codes de réponse</p>
          <div className="flex flex-wrap gap-2">
            {data?.codes.map((c) => (
              <span key={c.status} className={cn("px-3 py-1.5 rounded-lg text-sm font-mono", c.status >= 500 ? "bg-red-100 text-red-700" : c.status >= 400 ? "bg-amber-100 text-amber-700" : "bg-emerald-50 text-emerald-700")}>
                {c.status} <b>× {c.n}</b>
              </span>
            ))}
          </div>
          <p className="text-sm font-semibold mt-5 mb-2">Utilisateurs les plus actifs</p>
          <ul className="text-sm space-y-1">{data?.topUtilisateurs.map((u, i) => <li key={i} className="flex justify-between"><span>{u.utilisateur ?? "—"}</span><span className="text-[color:var(--color-muted)]">{u.n}</span></li>)}</ul>
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Table title="Routes les plus sollicitées" rows={data?.topRoutes ?? []} cols={[["method", ""], ["route", "Route"], ["n", "Appels"], ["latence", "ms"]]} />
        <Table
          title="Adresses IP (refus = 401/403/429)"
          rows={data?.topIps ?? []}
          cols={[["ip", "IP"], ["n", "Requêtes"], ["refus", "Refus"]]}
          highlight={(r) => Number(r.refus) >= 30}
        />
      </div>
    </div>
  );
}

function Table({ title, rows, cols, highlight }: { title: string; rows: Record<string, unknown>[]; cols: [string, string][]; highlight?: (r: Record<string, unknown>) => boolean }) {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
      <p className="text-sm font-semibold px-4 pt-4 pb-2">{title}</p>
      <table className="w-full text-xs">
        <thead><tr className="text-[color:var(--color-muted)] border-b border-[color:var(--color-border)]">{cols.map(([k, l]) => <th key={k} className="text-left px-4 py-2 font-semibold">{l}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={cn("border-b border-[color:var(--color-border)] last:border-0", highlight?.(r) && "bg-red-50")}>
              {cols.map(([k]) => <td key={k} className="px-4 py-1.5 font-mono">{String(r[k] ?? "—")}</td>)}
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={cols.length} className="px-4 py-6 text-center text-[color:var(--color-muted)]">Aucune donnée</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function JournauxTab() {
  const [type, setType] = useState("audit");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setTerm(q), 300);
    return () => clearTimeout(id);
  }, [q]);
  const { data } = useApi<{ data: (AuditRow | ReqRow | SysRow)[] }>("monitoring/journaux", { type, q: term || undefined });
  const rows = data?.data ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 items-center">
        <FilterSelect value={type} onChange={setType} options={[
          { value: "audit", label: "Journal d'audit (actions utilisateurs)" },
          { value: "requetes", label: "Journal des requêtes (trafic)" },
          { value: "systeme", label: "Journal système (erreurs applicatives)" },
        ]} />
        {type !== "systeme" && (
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--color-muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer…" className="pl-8 pr-3 py-2 rounded-lg border border-[color:var(--color-border)] text-sm" />
          </div>
        )}
        <ExportMenu rows={rows} name={`journal-${type}`} title={`Journal ${type}`} className="ml-auto" />
      </div>
      <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
        <table className="w-full text-xs">
          <tbody>
            {type === "audit" && (rows as AuditRow[]).map((r) => (
              <tr key={r.id} className="border-b border-[color:var(--color-border)] last:border-0">
                <td className="px-4 py-2 whitespace-nowrap text-[color:var(--color-muted)]">{fmtDateTime(r.createdAt)}</td>
                <td className="px-4 py-2 font-medium">{r.utilisateur ?? "—"}</td>
                <td className="px-4 py-2"><span className={cn("px-2 py-0.5 rounded-full", r.action.includes("echec") ? "bg-red-100 text-red-700" : r.action === "suppression" ? "bg-orange-100 text-orange-700" : "bg-gray-100")}>{r.action}</span></td>
                <td className="px-4 py-2">{r.description}</td>
                <td className="px-4 py-2 font-mono text-[color:var(--color-muted)]">{r.ip}</td>
              </tr>
            ))}
            {type === "requetes" && (rows as ReqRow[]).map((r) => (
              <tr key={r.id} className="border-b border-[color:var(--color-border)] last:border-0 font-mono">
                <td className="px-4 py-1.5 whitespace-nowrap text-[color:var(--color-muted)]">{fmtDateTime(r.createdAt)}</td>
                <td className="px-4 py-1.5">{r.method}</td>
                <td className="px-4 py-1.5">{r.path}</td>
                <td className={cn("px-4 py-1.5", r.status >= 500 ? "text-red-600" : r.status >= 400 ? "text-amber-600" : "text-emerald-600")}>{r.status}</td>
                <td className="px-4 py-1.5">{r.durationMs} ms</td>
                <td className="px-4 py-1.5 text-[color:var(--color-muted)]">{r.ip}</td>
              </tr>
            ))}
            {type === "systeme" && (rows as SysRow[]).map((r, i) => (
              <tr key={i} className="border-b border-[color:var(--color-border)] last:border-0 align-top">
                <td className="px-4 py-2 whitespace-nowrap text-[color:var(--color-muted)]">{r.date}</td>
                <td className="px-4 py-2"><span className={cn("px-2 py-0.5 rounded-full uppercase text-[10px] font-bold", ["error", "critical", "emergency", "alert"].includes(r.niveau) ? "bg-red-100 text-red-700" : r.niveau === "warning" ? "bg-amber-100 text-amber-700" : "bg-gray-100")}>{r.niveau}</span></td>
                <td className="px-4 py-2 font-mono whitespace-pre-wrap break-all">{r.message.slice(0, 600)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td className="px-4 py-10 text-center text-[color:var(--color-muted)]">Aucune entrée</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SanteTab() {
  const { data } = useApi<Health>("monitoring/sante");
  const labels: Record<string, string> = { baseDeDonnees: "Base de données MySQL", cache: "Cache", fileAttente: "File d'attente (e-mails, tâches)", tachesEchouees: "Tâches échouées" };
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4 space-y-2">
        <p className="text-sm font-semibold mb-2">Contrôles</p>
        {data && Object.entries(data.checks).map(([k, c]) => (
          <div key={k} className="flex items-center gap-3 text-sm">
            {c.ok ? <CheckCircle2 size={18} className="text-emerald-600" /> : <XCircle size={18} className="text-red-600" />}
            <span className="font-medium">{labels[k] ?? k}</span>
            <span className="text-xs text-[color:var(--color-muted)] ml-auto text-right">{c.detail}</span>
          </div>
        ))}
        <p className="text-sm font-semibold mt-5 mb-2">Environnement</p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {data && Object.entries(data.systeme).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[color:var(--color-muted)]">{k}</dt>
              <dd className="font-mono">{k === "tailleBase" || k === "memoirePhp" ? octets(Number(v)) : String(v)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Table title="Tables les plus volumineuses" rows={(data?.tables ?? []).map((t) => ({ ...t, taille: octets(Number(t.taille)) }))} cols={[["nom", "Table"], ["lignes", "Lignes"], ["taille", "Taille"]]} />
    </div>
  );
}

export default function SurveillancePage() {
  const [tab, setTab] = useState("trafic");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("onglet");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (t) setTab(t);
  }, []);

  return (
    <ERPLayout title="Support informatique — Audit & surveillance">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title="Audit & surveillance"
          subtitle="Trafic de l'API, journaux d'activité, santé de l'infrastructure"
          icon={Activity}
          tabs={TABS}
          activeTab={tab}
          onTabChange={setTab}
        />
        {tab === "trafic" && <TraficTab />}
        {tab === "journaux" && <JournauxTab />}
        {tab === "sante" && <SanteTab />}
      </div>
    </ERPLayout>
  );
}
