import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { filiales } from "@/lib/data/store";
import { factures, formatMontant } from "@/lib/data/finance";
import { employes } from "@/lib/data/employes";
import { pointages } from "@/lib/data/pointages";

/** CA facturé du mois par filiale, tendance vs mois précédent, effectif et présence du jour. */
export function FilialeSummary() {
  const now = new Date();
  const mois = now.toISOString().slice(0, 7);
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 15).toISOString().slice(0, 7);
  const today = now.toISOString().slice(0, 10);
  const ca = (nom: string, m: string) =>
    factures.filter((f) => f.filiale === nom && f.date.startsWith(m) && !["brouillon", "annulee"].includes(f.statut)).reduce((s, f) => s + f.montantTTC, 0);

  const rows = filiales.map((f) => {
    const caMois = ca(f.nom, mois);
    const caPrev = ca(f.nom, prev);
    const emps = employes.filter((e) => e.filiale === f.nom);
    const presents = pointages.filter((p) => p.date === today && p.entree && p.filiale === f.nom).length;
    return {
      name: f.nom,
      color: f.couleur,
      caNum: caMois,
      trend: caPrev ? Math.round(((caMois - caPrev) / caPrev) * 1000) / 10 : null,
      employes: emps.length,
      taux: emps.length ? Math.round((presents / emps.length) * 100) : 0,
    };
  }).sort((a, b) => b.caNum - a.caNum);

  const maxCa = Math.max(1, ...rows.map((f) => f.caNum));

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[color:var(--color-foreground)]">Performance par filiale</h3>
        <span className="text-xs text-[color:var(--color-muted)] capitalize">{now.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>
      </div>
      <div className="space-y-3">
        {rows.map((f) => (
          <div key={f.name} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: f.color }} />
                <span className="text-xs font-medium text-[color:var(--color-foreground)] truncate">{f.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 ml-2">
                <span className="text-xs font-bold text-[color:var(--color-foreground)]">{formatMontant(f.caNum)}</span>
                {f.trend !== null && (
                  <div className={cn("flex items-center gap-0.5 text-xs font-medium", f.trend >= 0 ? "text-[color:var(--color-success)]" : "text-[color:var(--color-danger)]")}>
                    {f.trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {Math.abs(f.trend)}%
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${(f.caNum / maxCa) * 100}%`, background: f.color }} />
              </div>
              <span className="text-xs text-[color:var(--color-muted)] shrink-0">{f.employes} emp.</span>
              <span className="text-xs text-[color:var(--color-muted)] shrink-0">{f.taux}% présence</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
