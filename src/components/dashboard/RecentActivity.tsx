import Link from "next/link";
import { FileText, UserCheck, AlertTriangle, DollarSign, Package, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { transactions, factures, formatMontant } from "@/lib/data/finance";
import { demandesConge, statutCongeLabels } from "@/lib/data/conges";
import { produits } from "@/lib/data/commercial";

type Activity = {
  id: string;
  type: "facture" | "conge" | "alerte" | "paiement" | "stock";
  title: string;
  description: string;
  date: string;
  filiale: string;
};

const typeMap: Record<Activity["type"], { Icon: LucideIcon; bg: string; text: string }> = {
  facture: { Icon: FileText, bg: "bg-blue-100", text: "text-blue-600" },
  conge: { Icon: UserCheck, bg: "bg-orange-100", text: "text-orange-600" },
  alerte: { Icon: AlertTriangle, bg: "bg-amber-100", text: "text-amber-600" },
  paiement: { Icon: DollarSign, bg: "bg-emerald-100", text: "text-emerald-700" },
  stock: { Icon: Package, bg: "bg-red-100", text: "text-red-600" },
};

/** Fil d'activité construit à partir des dernières écritures, factures, congés et stocks. */
function buildActivities(): Activity[] {
  const items: Activity[] = [
    ...transactions.slice(0, 8).map((t) => ({
      id: `t${t.id}`,
      type: (t.credit > 0 ? "paiement" : "facture") as Activity["type"],
      title: t.libelle,
      description: `${t.tiers} — ${formatMontant(t.credit || t.debit)} (${t.journal})`,
      date: t.date,
      filiale: t.filiale,
    })),
    ...factures.slice(0, 5).map((f) => ({
      id: `f${f.id}`,
      type: "facture" as const,
      title: `Facture ${f.numero} — ${f.client}`,
      description: `${f.description} — ${formatMontant(f.montantTTC)}`,
      date: f.date,
      filiale: f.filiale,
    })),
    ...demandesConge.slice(0, 5).map((c) => ({
      id: `c${c.id}`,
      type: "conge" as const,
      title: `Congé ${statutCongeLabels[c.statut].toLowerCase()} — ${c.employeNom}`,
      description: `${c.type} · ${c.jours} j à partir du ${new Date(c.dateDebut).toLocaleDateString("fr-FR")}`,
      date: c.dateDemandeY,
      filiale: c.filiale,
    })),
  ];
  const stock = produits
    .filter((p) => p.actif && p.stock < 999 && p.stock <= 5)
    .map((p) => ({ id: `p${p.id}`, type: "stock" as const, title: `Stock bas — ${p.nom}`, description: `Quantité : ${p.stock} ${p.unite}`, date: "", filiale: p.filiale }));

  return [...stock, ...items.sort((a, b) => b.date.localeCompare(a.date))].slice(0, 6);
}

function quand(date: string) {
  if (!date) return "En cours";
  const today = new Date().toISOString().slice(0, 10);
  if (date === today) return "Aujourd'hui";
  if (date > today) return `Prévu le ${new Date(date).toLocaleDateString("fr-FR")}`;
  return new Date(date).toLocaleDateString("fr-FR");
}

export function RecentActivity() {
  const activities = buildActivities();

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-[color:var(--color-foreground)]">Activité récente</h3>
        <Link href="/finance/transactions" className="text-xs text-[color:var(--color-primary)] hover:underline font-medium">
          Voir tout
        </Link>
      </div>
      <div className="space-y-3">
        {activities.length === 0 && <p className="text-sm text-[color:var(--color-muted)]">Aucune activité</p>}
        {activities.map((a) => {
          const { Icon, bg, text } = typeMap[a.type];
          return (
            <div key={a.id} className="flex items-start gap-3">
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", bg)}>
                <Icon size={15} className={text} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[color:var(--color-foreground)] truncate">{a.title}</p>
                <p className="text-xs text-[color:var(--color-muted)] truncate">{a.description}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-[color:var(--color-muted)] opacity-60">{quand(a.date)}</span>
                  {a.filiale && (
                    <span className="text-xs text-[color:var(--color-primary)] bg-[#E8F5E9] px-1.5 py-0.5 rounded-full">{a.filiale}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
