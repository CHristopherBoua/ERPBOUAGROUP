/**
 * Hydratation des données métier depuis MySQL (GET /api/bootstrap).
 *
 * Les écrans historiques importent des tableaux (employes, factures…) depuis
 * src/lib/data/*. Ces tableaux sont vidés puis remplis en place avec les
 * données réelles avant le rendu des pages : aucune page n'a besoin d'être
 * réécrite, et un rafraîchissement remonte simplement l'arbre React.
 */
import { api } from "@/lib/api";
import { employes } from "./employes";
import { demandesConge } from "./conges";
import { pointages } from "./pointages";
import { transactions, budgets, factures } from "./finance";
import { evolutionMensuelle, filialesJour, recalculerTotauxJour } from "./dashboard";
import { clients, opportunites, devis, produits, commissions } from "./commercial";
import { postes, candidats, bulletins, formations, evaluations } from "./rh-extra";

export type Filiale = {
  id: string;
  nom: string;
  code: string | null;
  couleur: string;
  effectif?: number;
  objectifMensuel: number;
  actif: boolean;
};

export type Kpis = {
  employes: number;
  employesActifs: number;
  congesEnAttente: number;
  facturesImpayees: number;
  pipeline: number;
  ticketsOuverts: number;
  alertesCritiques: number;
  stockBas: number;
};

export const filiales: Filiale[] = [];
export const kpis: Partial<Kpis> = {};

// Clé de l'API → tableau à remplir.
const TARGETS: Record<string, unknown[]> = {
  filiales,
  employes,
  demandesConge,
  pointages,
  transactions,
  budgets,
  factures,
  evolutionMensuelle,
  filialesJour,
  clients,
  opportunites,
  devis,
  produits,
  commissions,
  postes,
  candidats,
  bulletins,
  formations,
  evaluations,
};

/** Les anciens écrans manipulent des identifiants en texte : on normalise id / xxxId. */
function normalize<T>(row: T): T {
  if (!row || typeof row !== "object") return row;
  const out: Record<string, unknown> = { ...(row as Record<string, unknown>) };
  for (const [k, v] of Object.entries(out)) {
    if ((k === "id" || k.endsWith("Id")) && typeof v === "number") out[k] = String(v);
  }
  return out as T;
}

export function hydrate(payload: Record<string, unknown>) {
  for (const [key, target] of Object.entries(TARGETS)) {
    const rows = payload[key];
    if (!Array.isArray(rows)) continue;
    target.splice(0, target.length, ...rows.map(normalize));
  }
  if (payload.kpis && typeof payload.kpis === "object") Object.assign(kpis, payload.kpis);
  recalculerTotauxJour();
}

export async function loadBootstrap() {
  const payload = await api<Record<string, unknown>>("bootstrap");
  hydrate(payload);
  return payload;
}

/** Jeu de données principal de chaque écran historique (pour l'export global). */
export const DATASET_BY_PATH: Record<string, { label: string; rows: unknown[] }> = {
  "/rh/employes": { label: "employes", rows: employes },
  "/rh/organigramme": { label: "employes", rows: employes },
  "/rh/conges": { label: "conges", rows: demandesConge },
  "/rh/presences/pointages": { label: "pointages", rows: pointages },
  "/rh/recrutement": { label: "postes", rows: postes },
  "/rh/formations": { label: "formations", rows: formations },
  "/rh/evaluations": { label: "evaluations", rows: evaluations },
  "/rh/paie/bulletins": { label: "bulletins-paie", rows: bulletins },
  "/finance/transactions": { label: "transactions", rows: transactions },
  "/finance/budgets": { label: "budgets", rows: budgets },
  "/finance/facturation/clients": { label: "factures", rows: factures },
  "/finance/tresorerie": { label: "transactions", rows: transactions },
  "/finance/etats/grand-livre": { label: "grand-livre", rows: transactions },
  "/commercial/clients": { label: "clients", rows: clients },
  "/commercial/pipeline": { label: "opportunites", rows: opportunites },
  "/commercial/devis": { label: "devis", rows: devis },
  "/commercial/catalogue/produits": { label: "produits", rows: produits },
  "/commercial/catalogue/categories": { label: "produits", rows: produits },
  "/commercial/commissions": { label: "commissions", rows: commissions },
  "/dashboard": { label: "evolution-mensuelle", rows: evolutionMensuelle },
  "/admin/filiales": { label: "filiales", rows: filiales },
};
