"use client";

import { useState } from "react";
import { BarChart3, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from "recharts";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { useApi } from "@/lib/useApi";
import { formatMontant } from "@/lib/data/finance";
import { cn } from "@/lib/cn";

type Ligne = { compte: string; libelle: string; montant: number };
type Res = {
  exercice: number; produits: Ligne[]; charges: Ligne[]; totalProduits: number; totalCharges: number; resultat: number;
  mensuel: { mois: string; produits: number; charges: number; resultat: number }[];
  indicateurs: { label: string; ca: number; depenses: number }[];
  exercices: number[];
};

function Bloc({ titre, lignes, total, couleur }: { titre: string; lignes: Ligne[]; total: number; couleur: string }) {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-hidden">
      <div className={cn("px-4 py-3 font-semibold text-white flex justify-between", couleur)}>
        <span>{titre}</span><span>{formatMontant(total)}</span>
      </div>
      <table className="w-full text-sm">
        <tbody>
          {lignes.map((l) => (
            <tr key={l.compte} className="border-b border-[color:var(--color-border)] last:border-0">
              <td className="px-4 py-2 font-mono text-xs text-[color:var(--color-muted)] w-16">{l.compte}</td>
              <td className="px-4 py-2">{l.libelle}</td>
              <td className="px-4 py-2 text-right font-mono">{l.montant.toLocaleString("fr-FR", { maximumFractionDigits: 0 })}</td>
              <td className="px-4 py-2 text-right text-xs text-[color:var(--color-muted)] w-14">{total ? Math.round((l.montant / total) * 100) : 0}%</td>
            </tr>
          ))}
          {lignes.length === 0 && <tr><td className="px-4 py-6 text-center text-[color:var(--color-muted)]">Aucune écriture</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/** Compte de résultat calculé sur les écritures : classe 7 (produits) − classe 6 (charges). */
export default function ResultatPage() {
  const [exercice, setExercice] = useState(String(new Date().getFullYear()));
  const { data, loading } = useApi<Res>("finance/resultat", { exercice });
  const marge = data && data.totalProduits ? (data.resultat / data.totalProduits) * 100 : null;

  return (
    <ERPLayout title="Finance — Compte de résultat">
      <div className="max-w-[1400px] space-y-5">
        <PageHeader
          title="Compte de résultat"
          subtitle={`Exercice ${exercice} — calculé à partir des écritures comptables`}
          icon={BarChart3}
          actions={
            <ExportMenu
              rows={[
                ...(data?.produits ?? []).map((l) => ({ section: "Produits", ...l })),
                ...(data?.charges ?? []).map((l) => ({ section: "Charges", ...l })),
                { section: "Résultat", compte: "", libelle: "Résultat de l'exercice", montant: data?.resultat ?? 0 },
              ]}
              name={`compte-de-resultat-${exercice}`}
              title={`Compte de résultat ${exercice}`}
            />
          }
        />
        <FilterSelect value={exercice} onChange={setExercice} options={(data?.exercices ?? [Number(exercice)]).map((a) => ({ value: String(a), label: `Exercice ${a}` }))} />

        {loading && !data ? (
          <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[color:var(--color-muted)]" /></div>
        ) : data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { l: "Total produits", v: formatMontant(data.totalProduits), c: "text-emerald-700" },
                { l: "Total charges", v: formatMontant(data.totalCharges), c: "text-red-600" },
                { l: "Résultat net", v: formatMontant(data.resultat), c: data.resultat >= 0 ? "text-emerald-700" : "text-red-600" },
                { l: "Marge nette", v: marge === null ? "—" : `${marge.toFixed(1)} %`, c: "" },
              ].map((k) => (
                <div key={k.l} className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
                  <p className={cn("text-xl font-bold", k.c)}>{k.v}</p>
                  <p className="text-xs text-[color:var(--color-muted)]">{k.l}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
              <p className="text-sm font-semibold mb-3">Produits, charges et résultat par mois</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.mensuel}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                    <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v: number) => `${(v / 1e6).toFixed(0)}M`} />
                    <Tooltip formatter={(v) => formatMontant(Number(v))} />
                    <Legend />
                    <ReferenceLine y={0} stroke="#ccc" />
                    <Bar dataKey="produits" name="Produits" fill="#2E7D32" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="charges" name="Charges" fill="#EF5350" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="resultat" name="Résultat" fill="#DC5E13" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <Bloc titre="Produits (classe 7)" lignes={data.produits} total={data.totalProduits} couleur="bg-emerald-700" />
              <Bloc titre="Charges (classe 6)" lignes={data.charges} total={data.totalCharges} couleur="bg-red-600" />
            </div>

            {data.indicateurs.length > 0 && (
              <p className="text-xs text-[color:var(--color-muted)]">
                Pour comparaison, les indicateurs de pilotage consolidés saisis pour {exercice} totalisent un CA de{" "}
                {formatMontant(data.indicateurs.reduce((s, i) => s + i.ca, 0))} et des dépenses de {formatMontant(data.indicateurs.reduce((s, i) => s + i.depenses, 0))}.
                L&apos;écart correspond aux opérations non encore saisies en écritures.
              </p>
            )}
          </>
        )}
      </div>
    </ERPLayout>
  );
}
