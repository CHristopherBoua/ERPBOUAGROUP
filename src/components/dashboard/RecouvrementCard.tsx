"use client";
import { factures, formatMontant } from "@/lib/data/finance";
import { CheckCircle2, Clock4, AlertCircle } from "lucide-react";

export function RecouvrementCard() {
  const active = factures.filter(f => f.statut !== "brouillon" && f.statut !== "annulee");
  const totalFacture  = active.reduce((s, f) => s + f.montantTTC, 0);
  const totalEncaisse = active.reduce((s, f) => s + (f.montantTTC - f.soldeRestant), 0);
  const totalRestant  = totalFacture - totalEncaisse;
  const taux = totalFacture > 0 ? (totalEncaisse / totalFacture) * 100 : 0;

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">
            Taux de recouvrement — Année 2026
          </h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">Encaissé vs Facturé</p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-2xl font-bold text-[color:var(--color-primary)]">{taux.toFixed(1)}%</span>
          <p className="text-xs text-[color:var(--color-muted)]">Taux global</p>
        </div>
      </div>

      <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden mb-1">
        <div
          className="h-full bg-gradient-to-r from-[color:var(--color-primary)] to-[color:var(--color-accent)] rounded-full transition-all"
          style={{ width: `${taux}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-[color:var(--color-muted)] mb-4">
        <span>0%</span>
        <span>100%</span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
            <Clock4 size={15} className="text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-[color:var(--color-muted)]">Facturé</p>
            <p className="text-sm font-semibold text-[color:var(--color-foreground)]">{formatMontant(totalFacture)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
            <CheckCircle2 size={15} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-xs text-[color:var(--color-muted)]">Encaissé</p>
            <p className="text-sm font-semibold text-emerald-600">{formatMontant(totalEncaisse)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
            <AlertCircle size={15} className="text-red-500" />
          </div>
          <div>
            <p className="text-xs text-[color:var(--color-muted)]">Restant</p>
            <p className="text-sm font-semibold text-red-500">{formatMontant(totalRestant)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
