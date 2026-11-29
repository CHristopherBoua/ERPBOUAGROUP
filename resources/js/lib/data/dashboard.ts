export type MoisEvolution = {
  mois: string;
  label: string;
  ca: number;
  depenses: number;
  atteints: number;
  partiels: number;
  nonAtteints: number;
  tauxMoyen: number;
  objectif: number;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const evolutionMensuelle: MoisEvolution[] = [];

export type FilialeJour = {
  nom: string;
  entrees: number;
  caMois: number;
  depensesMois: number;
  visiteurs: number;
  clients: number;
  color: string;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const filialesJour: FilialeJour[] = [];

// Totaux du jour, recalculés à chaque chargement des données (liaisons ES « live »).
export let entreesDuJour = 0;
export let visiteursTotaux = 0;
export let clientsTotaux = 0;

export function recalculerTotauxJour() {
  entreesDuJour = filialesJour.reduce((s, f) => s + f.entrees, 0);
  visiteursTotaux = filialesJour.reduce((s, f) => s + f.visiteurs, 0);
  clientsTotaux = filialesJour.reduce((s, f) => s + f.clients, 0);
}
