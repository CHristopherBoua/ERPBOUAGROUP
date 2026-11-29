export type Transaction = {
  id: string;
  date: string;
  libelle: string;
  tiers: string;
  compte: string;
  journal: "Achats" | "Ventes" | "Banque" | "Caisse" | "OD" | "Paie";
  debit: number;
  credit: number;
  devise: string;
  filiale: string;
  statut: "valide" | "en_attente" | "rapproche" | "annule";
  reference: string;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const transactions: Transaction[] = [];

export const statutTxColors: Record<Transaction["statut"], string> = {
  valide: "bg-emerald-100 text-emerald-700",
  en_attente: "bg-amber-100 text-amber-700",
  rapproche: "bg-blue-100 text-blue-700",
  annule: "bg-gray-100 text-gray-500",
};

export const statutTxLabels: Record<Transaction["statut"], string> = {
  valide: "Validé",
  en_attente: "En attente",
  rapproche: "Rapproché",
  annule: "Annulé",
};

// ---- BUDGETS ----
export type LigneBudget = {
  id: string;
  categorie: string;
  poste: string;
  filiale: string;
  departement: string;
  budgetInitial: number;
  budgetRevise: number;
  engage: number;
  realise: number;
  devise: string;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const budgets: LigneBudget[] = [];

// ---- FACTURES ----
export type Facture = {
  id: string;
  numero: string;
  date: string;
  echeance: string;
  client: string;
  description: string;
  montantHT: number;
  tva: number;
  montantTTC: number;
  devise: string;
  filiale: string;
  statut: "brouillon" | "envoyee" | "partiellement_payee" | "payee" | "en_retard" | "annulee";
  soldeRestant: number;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const factures: Facture[] = [];

export const statutFactureColors: Record<Facture["statut"], string> = {
  brouillon: "bg-gray-100 text-gray-600",
  envoyee: "bg-blue-100 text-blue-700",
  partiellement_payee: "bg-amber-100 text-amber-700",
  payee: "bg-emerald-100 text-emerald-700",
  en_retard: "bg-red-100 text-red-700",
  annulee: "bg-gray-100 text-gray-400",
};

export const statutFactureLabels: Record<Facture["statut"], string> = {
  brouillon: "Brouillon",
  envoyee: "Envoyée",
  partiellement_payee: "Partiel",
  payee: "Payée",
  en_retard: "En retard",
  annulee: "Annulée",
};

export function formatMontant(n: number, devise = "FCFA"): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} Mrd ${devise}`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M ${devise}`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)} K ${devise}`;
  return `${n.toLocaleString("fr-FR")} ${devise}`;
}
