"use client";

import { useMemo, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar, FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { fmtDate } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/cn";

type Ecriture = { id: number; date: string; reference: string | null; libelle: string; tiers: string | null; journal: string; debit: number; credit: number; solde: number; filiale: string | null };
type Compte = { numero: string; libelle: string; classe: string; totalDebit: number; totalCredit: number; solde: number; ecritures: Ecriture[] };
type Res = { exercice: number; comptes: Compte[]; totaux: { debit: number; credit: number }; exercices: number[] };

const CLASSES: Record<string, string> = { "1": "Capitaux", "2": "Immobilisations", "3": "Stocks", "4": "Tiers", "5": "Trésorerie", "6": "Charges", "7": "Produits" };
const n = (v: number) => (v ? v.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) : "—");

export default function GrandLivrePage() {
  const [exercice, setExercice] = useState(String(new Date().getFullYear()));
  const { data, loading } = useApi<Res>("finance/grand-livre", { exercice });
  const [search, setSearch] = useState("");
  const [classe, setClasse] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const comptes = useMemo(
    () => (data?.comptes ?? []).filter((c) => (!classe || c.classe === classe) && (!search || `${c.numero} ${c.libelle}`.toLowerCase().includes(search.toLowerCase()))),
    [data, classe, search]
  );
  const compte = comptes.find((c) => c.numero === selected) ?? comptes[0];

  return (
    <ERPLayout title="Finance — Grand livre">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title="Grand livre"
          subtitle={data ? `Exercice ${data.exercice} · ${data.comptes.length} compte(s) mouvementé(s) · débit ${n(data.totaux.debit)} / crédit ${n(data.totaux.credit)} FCFA` : undefined}
          icon={BookOpen}
          actions={
            <ExportMenu
              rows={(data?.comptes ?? []).flatMap((c) => c.ecritures.map((e) => ({ compte: c.numero, intitule: c.libelle, ...e })))}
              name={`grand-livre-${exercice}`}
              title={`Grand livre ${exercice}`}
              columns={[
                { key: "compte", label: "Compte" }, { key: "intitule", label: "Intitulé" }, { key: "date", label: "Date" }, { key: "journal", label: "Journal" },
                { key: "reference", label: "Pièce" }, { key: "libelle", label: "Libellé" }, { key: "debit", label: "Débit" }, { key: "credit", label: "Crédit" }, { key: "solde", label: "Solde" },
              ]}
            />
          }
        />
        <div className="flex flex-wrap gap-3">
          <FilterSelect value={exercice} onChange={setExercice} options={(data?.exercices ?? [Number(exercice)]).map((a) => ({ value: String(a), label: `Exercice ${a}` }))} />
          <FilterSelect value={classe} onChange={setClasse} options={[{ value: "", label: "Toutes les classes" }, ...Object.entries(CLASSES).map(([value, l]) => ({ value, label: `${value} — ${l}` }))]} />
          <SearchBar value={search} onChange={setSearch} placeholder="N° ou intitulé de compte…" className="w-full sm:w-64" />
        </div>

        {loading && !data ? (
          <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[color:var(--color-muted)]" /></div>
        ) : (
          <div className="grid lg:grid-cols-[320px_1fr] gap-4">
            <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-hidden">
              {comptes.map((c) => (
                <button
                  key={c.numero}
                  onClick={() => setSelected(c.numero)}
                  className={cn("w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50", compte?.numero === c.numero && "bg-[#FFF0E8]")}
                >
                  <span className="min-w-0"><span className="font-mono text-xs text-[color:var(--color-primary)]">{c.numero}</span><span className="block text-sm truncate">{c.libelle}</span></span>
                  <span className={cn("text-xs font-semibold whitespace-nowrap", c.solde < 0 ? "text-red-600" : "text-emerald-700")}>{n(Math.abs(c.solde))} {c.solde < 0 ? "C" : "D"}</span>
                </button>
              ))}
              {comptes.length === 0 && <p className="p-6 text-sm text-center text-[color:var(--color-muted)]">Aucune écriture sur cet exercice</p>}
            </div>

            {compte && (
              <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
                <div className="px-4 py-3 border-b border-[color:var(--color-border)] flex flex-wrap gap-4 items-baseline">
                  <h3 className="font-semibold"><span className="font-mono text-[color:var(--color-primary)]">{compte.numero}</span> — {compte.libelle}</h3>
                  <span className="text-xs text-[color:var(--color-muted)]">Débit {n(compte.totalDebit)} · Crédit {n(compte.totalCredit)} · Solde {n(Math.abs(compte.solde))} {compte.solde < 0 ? "créditeur" : "débiteur"}</span>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs uppercase tracking-wider text-[color:var(--color-muted)]">
                      <th className="text-left px-4 py-2">Date</th><th className="text-left px-4 py-2">Jnl</th><th className="text-left px-4 py-2">Pièce</th>
                      <th className="text-left px-4 py-2">Libellé</th><th className="text-right px-4 py-2">Débit</th><th className="text-right px-4 py-2">Crédit</th><th className="text-right px-4 py-2">Solde</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compte.ecritures.map((e) => (
                      <tr key={e.id} className="border-b border-[color:var(--color-border)] last:border-0">
                        <td className="px-4 py-2 whitespace-nowrap">{fmtDate(e.date)}</td>
                        <td className="px-4 py-2 text-xs">{e.journal}</td>
                        <td className="px-4 py-2 font-mono text-xs">{e.reference ?? "—"}</td>
                        <td className="px-4 py-2">{e.libelle}<span className="block text-xs text-[color:var(--color-muted)]">{[e.tiers, e.filiale].filter(Boolean).join(" · ")}</span></td>
                        <td className="px-4 py-2 text-right font-mono">{n(e.debit)}</td>
                        <td className="px-4 py-2 text-right font-mono">{n(e.credit)}</td>
                        <td className={cn("px-4 py-2 text-right font-mono font-semibold", e.solde < 0 ? "text-red-600" : "")}>{n(Math.abs(e.solde))} {e.solde < 0 ? "C" : "D"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </ERPLayout>
  );
}
