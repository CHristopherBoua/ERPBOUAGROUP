import { filialesJour } from "@/lib/mock/dashboard";
import { formatMontant } from "@/lib/mock/finance";
import { Receipt } from "lucide-react";

export function DepensesParEntite() {
  const sorted = [...filialesJour].sort((a, b) => b.depensesMois - a.depensesMois);
  const max = sorted[0]?.depensesMois ?? 1;
  const total = sorted.reduce((s, f) => s + f.depensesMois, 0);

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Receipt size={15} className="text-red-500" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Dépenses du mois par entité</h3>
        </div>
        <div>
          <span className="text-sm font-bold text-red-600">{formatMontant(total)}</span>
          <p className="text-xs text-[color:var(--color-muted)] text-right">Total mois</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-[color:var(--color-muted)] border-b border-gray-100">
              <th className="text-left pb-2 font-medium">Entité</th>
              <th className="text-right pb-2 font-medium">Dépenses du mois</th>
              <th className="text-right pb-2 font-medium w-32">Répartition</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(f => (
              <tr key={f.nom} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                <td className="py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                    <span className="text-xs font-medium text-[color:var(--color-foreground)] truncate max-w-[150px]">
                      {f.nom}
                    </span>
                  </div>
                </td>
                <td className="py-2.5 text-right text-xs font-semibold text-red-600">
                  {formatMontant(f.depensesMois)}
                </td>
                <td className="py-2.5 pl-4">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="w-16 h-1.5 bg-red-50 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-red-400"
                        style={{ width: `${(f.depensesMois / max) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-[color:var(--color-muted)] w-8 text-right">
                      {((f.depensesMois / total) * 100).toFixed(1)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
