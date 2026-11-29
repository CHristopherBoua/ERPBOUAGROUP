export type Pointage = {
  id: string;
  employeId: string;
  employeNom: string;
  filiale: string;
  site: string;
  date: string;
  entree: string | null;
  sortie: string | null;
  heuresTravaillees: number;
  heuresSup: number;
  retard: number;
  mode: "Badgeuse" | "Mobile GPS" | "Web" | "Biométrie";
  statut: "valide" | "en_cours" | "absent" | "conge" | "contestation";
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const pointages: Pointage[] = [];

export const statutPointageColors: Record<Pointage["statut"], string> = {
  valide: "bg-emerald-100 text-emerald-700",
  en_cours: "bg-blue-100 text-blue-700",
  absent: "bg-red-100 text-red-700",
  conge: "bg-amber-100 text-amber-700",
  contestation: "bg-orange-100 text-orange-700",
};

export const statutPointageLabels: Record<Pointage["statut"], string> = {
  valide: "Validé",
  en_cours: "En cours",
  absent: "Absent",
  conge: "Congé",
  contestation: "Contestation",
};
