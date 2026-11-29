"use client";

import { useMemo, useState } from "react";
import { LineChart as LineIcon, Play, Loader2, BarChart3, PieChart as PieIcon, Table2 } from "lucide-react";
import {
  ComposedChart, Bar, Line, BarChart, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { inputClass, btnPrimary } from "@/components/ui/Modal";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { formatMontant } from "@/lib/data/finance";
import { cn } from "@/lib/cn";

type Overview = {
  kpis: Record<string, number | null>;
  caParMois: { mois: string; ca: number; encaisse: number }[];
  depensesParMois: { mois: string; depenses: number; recettes: number }[];
  caParFiliale: { filiale: string; couleur: string; ca: number }[];
  pipelineParEtape: { etape: string; nombre: number; valeur: number }[];
  effectifParDepartement: { departement: string | null; nombre: number }[];
  topClients: { nom: string; ca: number; factures: number }[];
};
type Catalog = { data: { cle: string; label: string; dimensions: { cle: string; label: string }[]; mesures: { cle: string; label: string }[] }[] };

const PALETTE = ["#DC5E13", "#D4A017", "#1565C0", "#00897B", "#6A1B9A", "#C62828", "#5D4037", "#455A64"];
const m = (v: number | null | undefined) => (v === null || v === undefined ? "—" : formatMontant(v));

function Explorer() {
  const { data: cat } = useApi<Catalog>("analytics/catalogue");
  const [ds, setDs] = useState("factures");
  const [dim, setDim] = useState("filiale");
  const [mes, setMes] = useState<string[]>(["ttc"]);
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [vue, setVue] = useState<"barres" | "secteurs" | "table">("barres");
  const [rows, setRows] = useState<Record<string, number | string | null>[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const dataset = cat?.data.find((d) => d.cle === ds);
  const labelOf = (k: string) => dataset?.mesures.find((x) => x.cle === k)?.label ?? k;

  const changeDs = (k: string) => {
    setDs(k);
    const d = cat?.data.find((x) => x.cle === k);
    setDim(d?.dimensions[0]?.cle ?? "");
    setMes(d?.mesures[0] ? [d.mesures[0].cle] : []);
    setRows(null);
  };

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ data: Record<string, number | string | null>[] }>("analytics/explorer", {
        method: "POST",
        body: { dataset: ds, dimension: dim, mesures: mes, du: du || null, au: au || null },
      });
      setRows(res.data);
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Requête impossible");
    } finally {
      setBusy(false);
    }
  };

  if (!cat) return null;

  return (
    <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4 space-y-4">
      <div>
        <h3 className="font-semibold">Explorateur de données</h3>
        <p className="text-xs text-[color:var(--color-muted)]">Croisez n&apos;importe quel jeu de données de l&apos;ERP par dimension, puis exportez le résultat.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <label className="text-xs text-[color:var(--color-muted)]">Jeu de données
          <select className={inputClass} value={ds} onChange={(e) => changeDs(e.target.value)}>
            {cat.data.map((d) => <option key={d.cle} value={d.cle}>{d.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-[color:var(--color-muted)]">Regrouper par
          <select className={inputClass} value={dim} onChange={(e) => setDim(e.target.value)}>
            {dataset?.dimensions.map((d) => <option key={d.cle} value={d.cle}>{d.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-[color:var(--color-muted)]">Du<input type="date" className={inputClass} value={du} onChange={(e) => setDu(e.target.value)} /></label>
        <label className="text-xs text-[color:var(--color-muted)]">Au<input type="date" className={inputClass} value={au} onChange={(e) => setAu(e.target.value)} /></label>
        <div className="flex items-end">
          <button onClick={run} disabled={busy || !mes.length} className={cn(btnPrimary, "w-full")}>{busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} Analyser</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {dataset?.mesures.map((x) => (
          <label key={x.cle} className={cn("px-3 py-1.5 rounded-full border text-xs cursor-pointer", mes.includes(x.cle) ? "bg-[color:var(--color-primary)] text-white border-transparent" : "border-[color:var(--color-border)]")}>
            <input type="checkbox" hidden checked={mes.includes(x.cle)} onChange={(e) => setMes(e.target.checked ? [...mes, x.cle].slice(0, 4) : mes.filter((k) => k !== x.cle))} />
            {x.label}
          </label>
        ))}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {rows && (
        <div className="space-y-3">
          <div className="flex items-center gap-1">
            {([["barres", BarChart3], ["secteurs", PieIcon], ["table", Table2]] as const).map(([k, I]) => (
              <button key={k} onClick={() => setVue(k)} className={cn("p-1.5 rounded-md", vue === k ? "bg-[color:var(--color-primary)] text-white" : "text-[color:var(--color-muted)] hover:bg-gray-100")}><I size={16} /></button>
            ))}
            <ExportMenu
              className="ml-auto"
              rows={rows}
              name={`analyse-${ds}-${dim}`}
              title={`${dataset?.label} par ${dataset?.dimensions.find((d) => d.cle === dim)?.label}`}
              columns={[{ key: "dimension", label: dataset?.dimensions.find((d) => d.cle === dim)?.label ?? "Dimension" }, ...mes.map((k) => ({ key: k, label: labelOf(k) }))]}
            />
          </div>
          {vue === "table" ? (
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[color:var(--color-border)] text-xs text-[color:var(--color-muted)]"><th className="text-left py-2">{dataset?.dimensions.find((d) => d.cle === dim)?.label}</th>{mes.map((k) => <th key={k} className="text-right py-2">{labelOf(k)}</th>)}</tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-[color:var(--color-border)] last:border-0"><td className="py-1.5">{String(r.dimension)}</td>{mes.map((k) => <td key={k} className="text-right py-1.5 font-mono">{r[k] === null ? "—" : Number(r[k]).toLocaleString("fr-FR")}</td>)}</tr>)}</tbody>
            </table>
          ) : vue === "secteurs" ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={rows} dataKey={mes[0]} nameKey="dimension" outerRadius={120} label={(p: { name?: string }) => String(p.name ?? "")}>
                    {rows.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => Number(v).toLocaleString("fr-FR")} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="dimension" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(0)}M` : String(v))} />
                  <Tooltip formatter={(v) => Number(v).toLocaleString("fr-FR")} />
                  <Legend />
                  {mes.map((k, i) => <Bar key={k} dataKey={k} name={labelOf(k)} fill={PALETTE[i]} radius={[3, 3, 0, 0]} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function AnalyticsPage() {
  const { can } = useAuth();
  const { data } = useApi<Overview>("analytics/synthese");
  const k = data?.kpis ?? {};

  const mensuel = useMemo(() => {
    const map = new Map<string, { mois: string; ca?: number; encaisse?: number; depenses?: number; recettes?: number }>();
    data?.caParMois.forEach((r) => map.set(r.mois, { ...map.get(r.mois), mois: r.mois, ca: r.ca, encaisse: r.encaisse }));
    data?.depensesParMois.forEach((r) => map.set(r.mois, { ...map.get(r.mois), mois: r.mois, depenses: r.depenses, recettes: r.recettes }));
    return [...map.values()].sort((a, b) => a.mois.localeCompare(b.mois));
  }, [data]);

  const cards = [
    { l: "Chiffre d'affaires facturé", v: m(k.caTotal) },
    { l: "Taux de recouvrement", v: k.tauxRecouvrement === null || k.tauxRecouvrement === undefined ? "—" : `${k.tauxRecouvrement} %` },
    { l: "Pipeline pondéré", v: m(k.pipelinePondere) },
    { l: "Taux de conversion", v: k.tauxConversion === null || k.tauxConversion === undefined ? "—" : `${k.tauxConversion} %` },
    { l: "Masse salariale mensuelle", v: m(k.masseSalariale) },
    { l: "Effectif", v: k.effectif ?? "—" },
    { l: "Absentéisme (30 j)", v: k.tauxAbsenteisme === null || k.tauxAbsenteisme === undefined ? "—" : `${k.tauxAbsenteisme} %` },
    { l: "Clients / prospects", v: `${k.clients ?? "—"} / ${k.prospects ?? "—"}` },
    { l: "Contrats actifs", v: `${k.contratsActifs ?? "—"} · ${m(k.valeurContrats)}` },
    { l: "Tickets ouverts", v: k.ticketsOuverts ?? "—" },
    { l: "Appels (30 j)", v: k.appels30j ?? "—" },
  ];

  return (
    <ERPLayout title="Data Analyse">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader title="Data Analyse" subtitle="Indicateurs consolidés calculés en temps réel sur la base MySQL" icon={LineIcon} />

        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {cards.map((c) => (
            <div key={c.l} className="bg-white rounded-xl border border-[color:var(--color-border)] p-3">
              <p className="text-base font-bold leading-tight">{c.v}</p>
              <p className="text-[11px] text-[color:var(--color-muted)] mt-1">{c.l}</p>
            </div>
          ))}
        </div>

        <div className="grid xl:grid-cols-3 gap-4">
          <section className="xl:col-span-2 bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">Facturation, encaissements et dépenses par mois</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={mensuel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v: number) => `${(v / 1e6).toFixed(0)}M`} />
                  <Tooltip formatter={(v) => formatMontant(Number(v))} />
                  <Legend />
                  <Bar dataKey="ca" name="Facturé" fill="#DC5E13" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="encaisse" name="Encaissé" fill="#D4A017" radius={[3, 3, 0, 0]} />
                  <Line type="monotone" dataKey="depenses" name="Dépenses" stroke="#C62828" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">CA par filiale</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.caParFiliale ?? []} dataKey="ca" nameKey="filiale" innerRadius={55} outerRadius={95}>
                    {(data?.caParFiliale ?? []).map((f, i) => <Cell key={f.filiale} fill={f.couleur || PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatMontant(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">Pipeline par étape</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.pipelineParEtape ?? []} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="etape" width={90} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatMontant(Number(v))} />
                  <Bar dataKey="valeur" name="Valeur" fill="#1565C0" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">Effectif par département</h3>
            <ul className="space-y-1.5 text-sm">
              {data?.effectifParDepartement.map((d) => (
                <li key={d.departement ?? "—"} className="flex items-center gap-2">
                  <span className="flex-1 truncate">{d.departement ?? "Non renseigné"}</span>
                  <span className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden"><span className="block h-full bg-[color:var(--color-primary)]" style={{ width: `${(d.nombre / Math.max(...data.effectifParDepartement.map((x) => x.nombre))) * 100}%` }} /></span>
                  <span className="w-6 text-right text-[color:var(--color-muted)]">{d.nombre}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
            <h3 className="font-semibold text-sm mb-3">Top clients (facturé)</h3>
            <ol className="space-y-1.5 text-sm">
              {data?.topClients.map((c, i) => (
                <li key={c.nom} className="flex justify-between gap-2"><span className="truncate">{i + 1}. {c.nom}</span><span className="text-[color:var(--color-muted)] whitespace-nowrap">{formatMontant(c.ca)}</span></li>
              ))}
            </ol>
          </section>
        </div>

        {can("analytics") && <Explorer />}
      </div>
    </ERPLayout>
  );
}
