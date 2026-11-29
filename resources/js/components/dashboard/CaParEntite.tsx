import { filialesJour } from "@/lib/data/dashboard";
import { formatMontant } from "@/lib/data/finance";
import { ArrowDownCircle, BarChart3 } from "lucide-react";

export function CaParEntite() {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChart3 size={15} className="text-[color:var(--color-primary)]" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">CA Siège et filiales</h3>
        </div>
        <span className="text-xs text-[color:var(--color-muted)]">Aujourd'hui · Ce mois</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-[color:var(--color-muted)] border-b border-gray-100">
              <th className="text-left pb-2 font-medium">Entité</th>
              <th className="text-right pb-2 font-medium">Entrées aujourd'hui</th>
              <th className="text-right pb-2 font-medium">CA du mois</th>
              <th className="text-right pb-2 font-medium">% du total</th>
            </tr>
          </thead>
          <tbody>
            {filialesJour.map(f => {
              const totalMois = filialesJour.reduce((s, x) => s + x.caMois, 0);
              const pct = totalMois > 0 ? (f.caMois / totalMois) * 100 : 0;
              return (
                <tr key={f.nom} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                      <span className="font-medium text-[color:var(--color-foreground)] text-xs truncate max-w-[140px]">{f.nom}</span>
                    </div>
                  </td>
                  <td className="py-2.5 text-right">
                    <span className="text-xs font-semibold text-[color:var(--color-primary)]">
                      {formatMontant(f.entrees)}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <span className="text-xs font-semibold text-[color:var(--color-foreground)]">
                      {formatMontant(f.caMois)}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: f.color }}
                        />
                      </div>
                      <span className="text-xs text-[color:var(--color-muted)] w-8 text-right">{pct.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50 text-xs font-semibold">
              <td className="px-0 py-2 rounded-l-lg text-[color:var(--color-foreground)]">Total</td>
              <td className="py-2 text-right text-[color:var(--color-primary)]">
                {formatMontant(filialesJour.reduce((s, f) => s + f.entrees, 0))}
              </td>
              <td className="py-2 text-right text-[color:var(--color-foreground)]">
                {formatMontant(filialesJour.reduce((s, f) => s + f.caMois, 0))}
              </td>
              <td className="py-2 text-right rounded-r-lg text-[color:var(--color-muted)]">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
