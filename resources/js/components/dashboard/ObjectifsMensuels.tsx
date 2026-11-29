import { evolutionMensuelle } from "@/lib/data/dashboard";
import { CheckCircle2, MinusCircle, XCircle } from "lucide-react";

const data = evolutionMensuelle
  .filter(d => d.atteints + d.partiels + d.nonAtteints > 0)
  .slice(-12);

type StatutObj = "atteint" | "partiel" | "non_atteint";

function badge(statut: StatutObj) {
  if (statut === "atteint")
    return <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full"><CheckCircle2 size={11} />Atteint</span>;
  if (statut === "partiel")
    return <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full"><MinusCircle size={11} />Partiel</span>;
  return <span className="flex items-center gap-1 text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full"><XCircle size={11} />Non atteint</span>;
}

export function ObjectifsMensuels() {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Objectifs évalués par mois</h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">Source : RH → Performances</p>
        </div>
        <div className="flex gap-3 text-xs text-[color:var(--color-muted)]">
          <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-600" />Atteint</span>
          <span className="flex items-center gap-1"><MinusCircle size={11} className="text-amber-500" />Partiel</span>
          <span className="flex items-center gap-1"><XCircle size={11} className="text-red-500" />Non atteint</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-[color:var(--color-muted)] border-b border-gray-100">
              <th className="text-left pb-2 font-medium">Mois</th>
              <th className="text-center pb-2 font-medium">Atteints</th>
              <th className="text-center pb-2 font-medium">Partiels</th>
              <th className="text-center pb-2 font-medium">Non atteints</th>
              <th className="text-center pb-2 font-medium">Taux moyen</th>
              <th className="text-right pb-2 font-medium">Résultat global</th>
            </tr>
          </thead>
          <tbody>
            {data.map(d => {
              const total = d.atteints + d.partiels + d.nonAtteints;
              const score = total > 0 ? (d.atteints + d.partiels * 0.5) / total : 0;
              const statut: StatutObj = score >= 0.75 ? "atteint" : score >= 0.45 ? "partiel" : "non_atteint";
              return (
                <tr key={d.mois} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                  <td className="py-2 font-medium text-[color:var(--color-foreground)]">{d.mois}</td>
                  <td className="py-2 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-xs">{d.atteints}</span>
                  </td>
                  <td className="py-2 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-semibold text-xs">{d.partiels}</span>
                  </td>
                  <td className="py-2 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-100 text-red-600 font-semibold text-xs">{d.nonAtteints}</span>
                  </td>
                  <td className="py-2 text-center">
                    <span className={`font-semibold text-xs ${d.tauxMoyen >= 75 ? "text-emerald-600" : d.tauxMoyen >= 50 ? "text-amber-600" : "text-red-500"}`}>
                      {d.tauxMoyen}%
                    </span>
                  </td>
                  <td className="py-2 text-right">{badge(statut)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
