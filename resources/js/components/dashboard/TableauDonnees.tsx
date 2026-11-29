"use client";
import { useState } from "react";
import { evolutionMensuelle } from "@/lib/data/dashboard";
import { formatMontant } from "@/lib/data/finance";
import { CheckCircle2, MinusCircle, XCircle, Table2 } from "lucide-react";

export function TableauDonnees() {
  const [open, setOpen] = useState(false);

  const rows = evolutionMensuelle.slice(-12).map(d => {
    const total = d.atteints + d.partiels + d.nonAtteints;
    const taux = d.tauxMoyen;
    return { ...d, total, taux };
  });

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <button
        className="flex items-center justify-between w-full"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2">
          <Table2 size={15} className="text-[color:var(--color-primary)]" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Voir les données en tableau</h3>
        </div>
        <span className="text-xs text-[color:var(--color-muted)] font-medium">
          {open ? "Réduire ▲" : "Afficher ▼"}
        </span>
      </button>

      {open && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-[color:var(--color-muted)] bg-gray-50 rounded-lg">
                <th className="text-left px-3 py-2 font-medium rounded-l-lg">Mois</th>
                <th className="text-right px-3 py-2 font-medium">Chiffre d'affaires</th>
                <th className="text-right px-3 py-2 font-medium">Dépenses</th>
                <th className="text-center px-3 py-2 font-medium">
                  <span className="flex items-center justify-center gap-1 text-emerald-600"><CheckCircle2 size={11} />Atteints</span>
                </th>
                <th className="text-center px-3 py-2 font-medium">
                  <span className="flex items-center justify-center gap-1 text-amber-500"><MinusCircle size={11} />Partiels</span>
                </th>
                <th className="text-center px-3 py-2 font-medium">
                  <span className="flex items-center justify-center gap-1 text-red-500"><XCircle size={11} />Non atteints</span>
                </th>
                <th className="text-center px-3 py-2 font-medium rounded-r-lg">Taux moyen</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.mois}
                  className={`border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors ${
                    i === rows.length - 1 ? "font-semibold" : ""
                  }`}
                >
                  <td className="px-3 py-2.5 text-[color:var(--color-foreground)]">
                    {r.mois}
                    {i === rows.length - 1 && (
                      <span className="ml-2 text-xs bg-[#FFF0E8] text-[color:var(--color-primary)] px-1.5 py-0.5 rounded">
                        En cours
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium text-[color:var(--color-primary)]">
                    {formatMontant(r.ca)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-red-600">
                    {formatMontant(r.depenses)}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-xs">
                      {r.atteints}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-semibold text-xs">
                      {r.partiels}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-600 font-semibold text-xs">
                      {r.nonAtteints}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        r.taux >= 75 ? "bg-emerald-100 text-emerald-700" :
                        r.taux >= 50 ? "bg-amber-100 text-amber-700" :
                        "bg-red-100 text-red-600"
                      }`}
                    >
                      {r.taux}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 text-xs font-semibold text-[color:var(--color-foreground)]">
                <td className="px-3 py-2 rounded-l-lg">Totaux / Moyennes</td>
                <td className="px-3 py-2 text-right text-[color:var(--color-primary)]">
                  {formatMontant(rows.reduce((s, r) => s + r.ca, 0))}
                </td>
                <td className="px-3 py-2 text-right text-red-600">
                  {formatMontant(rows.reduce((s, r) => s + r.depenses, 0))}
                </td>
                <td className="px-3 py-2 text-center text-emerald-700">
                  {rows.reduce((s, r) => s + r.atteints, 0)}
                </td>
                <td className="px-3 py-2 text-center text-amber-700">
                  {rows.reduce((s, r) => s + r.partiels, 0)}
                </td>
                <td className="px-3 py-2 text-center text-red-600">
                  {rows.reduce((s, r) => s + r.nonAtteints, 0)}
                </td>
                <td className="px-3 py-2 text-center rounded-r-lg">
                  {Math.round(rows.reduce((s, r) => s + r.taux, 0) / rows.length)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
