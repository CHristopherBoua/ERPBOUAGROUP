"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, Landmark, Loader2, Pencil } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart, Line } from "recharts";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { formatMontant } from "@/lib/data/finance";
import { cn } from "@/lib/cn";

type Banque = { id: number; nom: string; numero: string | null; devise: string; solde: number; variation: number | null; dateReleve: string | null; filiale: string | null };
type Res = {
  banques: Banque[];
  mensuel: { mois: string; entrees: number; sorties: number; solde: number }[];
  previsions: { semaine: string; prevu: number; confirme: number; risque: number; sorties: number }[];
};

const m = (v: number) => Math.round(v / 1e5) / 10;

export default function TresoreriePage() {
  const { can, user } = useAuth();
  const { data, loading, reload } = useApi<Res>("finance/tresorerie");
  const [err, setErr] = useState<string | null>(null);
  const canWrite = can("finance") && !user?.lectureSeule;
  const total = (data?.banques ?? []).reduce((s, b) => s + b.solde, 0);

  // Mise à jour du solde à partir du dernier relevé bancaire.
  const releve = async (b: Banque) => {
    const v = prompt(`Nouveau solde de « ${b.nom} » (relevé du jour) :`, String(b.solde));
    if (v === null) return;
    try {
      await api(`comptes-bancaires/${b.id}`, { method: "PUT", body: { solde: Number(v.replace(/\s/g, "").replace(",", ".")), dateReleve: new Date().toISOString().slice(0, 10) } });
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Mise à jour impossible");
    }
  };

  return (
    <ERPLayout title="Finance — Trésorerie">
      <div className="max-w-[1500px] space-y-5">
        <PageHeader
          title="Tableau de trésorerie"
          subtitle={`Position consolidée : ${formatMontant(total)}`}
          icon={TrendingUp}
          actions={<ExportMenu rows={data?.banques ?? []} name="comptes-bancaires" title="Position de trésorerie" />}
        />
        {err && <p className="text-sm text-red-600">{err}</p>}

        {loading && !data ? (
          <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[color:var(--color-muted)]" /></div>
        ) : data && (
          <>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {data.banques.map((b) => (
                <div key={b.id} className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Landmark size={16} className="text-[color:var(--color-primary)] shrink-0" />
                      <p className="text-sm font-medium truncate">{b.nom}</p>
                    </div>
                    {canWrite && <button onClick={() => releve(b)} title="Saisir le relevé" className="p-1 rounded hover:bg-gray-100 text-[color:var(--color-muted)]"><Pencil size={13} /></button>}
                  </div>
                  <p className="text-xl font-bold mt-2">{formatMontant(b.solde, b.devise)}</p>
                  <div className="flex items-center justify-between text-xs text-[color:var(--color-muted)] mt-1">
                    <span className="font-mono">{b.numero}</span>
                    {b.variation !== null && (
                      <span className={cn("flex items-center gap-0.5 font-medium", b.variation >= 0 ? "text-emerald-700" : "text-red-600")}>
                        {b.variation >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}{Math.abs(b.variation)}%
                      </span>
                    )}
                  </div>
                  {b.dateReleve && <p className="text-[10px] text-[color:var(--color-muted)] mt-1">Relevé du {new Date(b.dateReleve).toLocaleDateString("fr-FR")}</p>}
                </div>
              ))}
              {data.banques.length === 0 && <p className="text-sm text-[color:var(--color-muted)]">Aucun compte bancaire enregistré.</p>}
            </div>

            <div className="grid xl:grid-cols-2 gap-4">
              <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
                <p className="text-sm font-semibold">Flux banque & caisse — 6 derniers mois</p>
                <p className="text-xs text-[color:var(--color-muted)] mb-3">En millions FCFA, d&apos;après les écritures des journaux Banque et Caisse</p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data.mensuel.map((r) => ({ ...r, entrees: m(r.entrees), sorties: m(r.sorties), solde: m(r.solde) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                      <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => `${v} M FCFA`} />
                      <Legend />
                      <Bar dataKey="entrees" name="Entrées" fill="#2E7D32" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="sorties" name="Sorties" fill="#EF5350" radius={[3, 3, 0, 0]} />
                      <Line dataKey="solde" name="Solde du mois" stroke="#DC5E13" strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
                <p className="text-sm font-semibold">Prévisions — 6 prochaines semaines</p>
                <p className="text-xs text-[color:var(--color-muted)] mb-3">Encaissements attendus (factures par échéance ; « à risque » = déjà échues) et décaissements (déclarations, frais)</p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.previsions.map((r) => ({ ...r, confirme: m(r.confirme), risque: m(r.risque), sorties: -m(r.sorties) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                      <XAxis dataKey="semaine" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => `${Math.abs(Number(v))} M FCFA`} />
                      <Legend />
                      <Bar dataKey="confirme" name="À encaisser" stackId="e" fill="#1565C0" />
                      <Bar dataKey="risque" name="À risque" stackId="e" fill="#D4A017" />
                      <Bar dataKey="sorties" name="À décaisser" fill="#EF5350" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ERPLayout>
  );
}
