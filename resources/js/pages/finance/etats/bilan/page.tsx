"use client";

import { useState } from "react";
import { Landmark, Loader2, AlertTriangle } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { useApi } from "@/lib/useApi";
import { formatMontant } from "@/lib/data/finance";

type Poste = { code: string; libelle: string; montant: number };
type Res = { exercice: number; actif: Poste[]; passif: Poste[]; totalActif: number; totalPassif: number; ecart: number; exercices: number[] };

function Colonne({ titre, postes, total, couleur }: { titre: string; postes: Poste[]; total: number; couleur: string }) {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-hidden">
      <div className={`px-4 py-3 font-semibold text-white ${couleur}`}>{titre}</div>
      <table className="w-full text-sm">
        <tbody>
          {postes.map((p) => (
            <tr key={p.code} className="border-b border-[color:var(--color-border)]">
              <td className="px-4 py-3">{p.libelle}</td>
              <td className={`px-4 py-3 text-right font-mono ${p.montant < 0 ? "text-red-600" : ""}`}>{p.montant.toLocaleString("fr-FR", { maximumFractionDigits: 0 })}</td>
              <td className="px-4 py-3 text-right text-xs text-[color:var(--color-muted)] w-14">{total > 0 ? `${Math.round((p.montant / total) * 100)}%` : "—"}</td>
            </tr>
          ))}
          <tr className="bg-gray-50 font-bold">
            <td className="px-4 py-3">Total</td>
            <td className="px-4 py-3 text-right font-mono">{total.toLocaleString("fr-FR", { maximumFractionDigits: 0 })}</td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Bilan simplifié au 31/12 de l'exercice, reconstitué à partir des écritures et des modules opérationnels. */
export default function BilanPage() {
  const [exercice, setExercice] = useState(String(new Date().getFullYear()));
  const { data, loading } = useApi<Res>("finance/bilan", { exercice });

  return (
    <ERPLayout title="Finance — Bilan">
      <div className="max-w-[1300px] space-y-5">
        <PageHeader
          title="Bilan simplifié"
          subtitle={`Situation au 31/12/${exercice}`}
          icon={Landmark}
          actions={
            <ExportMenu
              rows={[...(data?.actif ?? []).map((p) => ({ cote: "Actif", ...p })), ...(data?.passif ?? []).map((p) => ({ cote: "Passif", ...p }))]}
              name={`bilan-${exercice}`}
              title={`Bilan simplifié ${exercice}`}
            />
          }
        />
        <FilterSelect value={exercice} onChange={setExercice} options={(data?.exercices ?? [Number(exercice)]).map((a) => ({ value: String(a), label: `Exercice ${a}` }))} />

        {loading && !data ? (
          <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[color:var(--color-muted)]" /></div>
        ) : data && (
          <>
            <div className="grid lg:grid-cols-2 gap-4">
              <Colonne titre="Actif" postes={data.actif} total={data.totalActif} couleur="bg-[color:var(--color-primary)]" />
              <Colonne titre="Passif" postes={data.passif} total={data.totalPassif} couleur="bg-[color:var(--color-sidebar-bg)]" />
            </div>
            {Math.abs(data.ecart) > 1 && (
              <div className="flex gap-3 items-start bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <p>
                  Écart actif / passif : <b>{formatMontant(data.ecart)}</b>. Il correspond aux soldes qui ne sont pas encore saisis dans l&apos;ERP
                  (capital social, report à nouveau, emprunts, immobilisations d&apos;ouverture). Saisissez les écritures d&apos;ouverture
                  (comptes de classe 1 et 2) dans les transactions pour équilibrer le bilan.
                </p>
              </div>
            )}
            <p className="text-xs text-[color:var(--color-muted)]">
              Sources : écritures comptables (capitaux, immobilisations, tiers, résultat), factures non soldées (créances clients),
              catalogue valorisé (stocks), comptes bancaires (trésorerie), déclarations sociales à payer et notes de frais approuvées.
            </p>
          </>
        )}
      </div>
    </ERPLayout>
  );
}
