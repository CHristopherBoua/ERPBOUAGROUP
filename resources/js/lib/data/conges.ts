export type DemandeConge = {
  id: string;
  employeId: string;
  employeNom: string;
  employePoste: string;
  filiale: string;
  type: "Annuel" | "Maladie" | "Maternité" | "Paternité" | "Sans solde" | "Formation" | "RTT";
  dateDebut: string;
  dateFin: string;
  jours: number;
  statut: "en_attente" | "approuve" | "refuse" | "annule";
  motif: string;
  managerId: string;
  dateDemandeY: string;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const demandesConge: DemandeConge[] = [];

export const statutCongeLabels: Record<DemandeConge["statut"], string> = {
  en_attente: "En attente",
  approuve: "Approuvé",
  refuse: "Refusé",
  annule: "Annulé",
};

export const statutCongeColors: Record<DemandeConge["statut"], string> = {
  en_attente: "bg-amber-100 text-amber-700",
  approuve: "bg-emerald-100 text-emerald-700",
  refuse: "bg-red-100 text-red-700",
  annule: "bg-gray-100 text-gray-500",
};
