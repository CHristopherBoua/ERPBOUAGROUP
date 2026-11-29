import { factures, formatMontant, statutFactureColors, statutFactureLabels } from "@/lib/data/finance";
import { AlertCircle } from "lucide-react";

export function FacturesImpayees() {
  const impayees = factures
    .filter(f => f.soldeRestant > 0 && f.statut !== "brouillon" && f.statut !== "annulee")
    .sort((a, b) => b.soldeRestant - a.soldeRestant);

  const totalImpaye = impayees.reduce((s, f) => s + f.soldeRestant, 0);
  const enRetardCount = impayees.filter(f => f.statut === "en_retard").length;

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <AlertCircle size={15} className="text-red-500" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Factures impayées</h3>
        </div>
        <div className="flex items-center gap-2">
          {enRetardCount > 0 && (
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
              {enRetardCount} en retard
            </span>
          )}
          <span className="text-sm font-bold text-red-600">{formatMontant(totalImpaye)}</span>
        </div>
      </div>

      <div className="space-y-1">
        {impayees.map(f => (
          <div
            key={f.id}
            className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[color:var(--color-foreground)] truncate">{f.client}</p>
              <p className="text-xs text-[color:var(--color-muted)]">
                {f.numero} · Éch.{" "}
                {new Date(f.echeance).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "2-digit" })}
                {" · "}{f.filiale}
              </p>
            </div>
            <div className="flex items-center gap-2 ml-3 shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statutFactureColors[f.statut]}`}>
                {statutFactureLabels[f.statut]}
              </span>
              <span className="text-sm font-semibold text-[color:var(--color-foreground)] min-w-[80px] text-right">
                {formatMontant(f.soldeRestant)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
