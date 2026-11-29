export type Employe = {
  id: string;
  matricule: string;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  poste: string;
  departement: string;
  filiale: string;
  statut: "actif" | "conge" | "absent" | "formation" | "suspendu";
  dateEmbauche: string;
  salaire: number;
  devise: string;
  managerId: string | null;
  site: string;
  typeContrat: "CDI" | "CDD" | "Stage" | "Prestataire";
  avatar?: string;
  soldeConge: number;
  congesPris: number;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const employes: Employe[] = [];

export function getEmployeById(id: string) {
  return employes.find((e) => e.id === id);
}

export const statutLabels: Record<Employe["statut"], string> = {
  actif: "Actif",
  conge: "En congé",
  absent: "Absent",
  formation: "En formation",
  suspendu: "Suspendu",
};

export const statutColors: Record<Employe["statut"], string> = {
  actif: "bg-emerald-100 text-emerald-700",
  conge: "bg-amber-100 text-amber-700",
  absent: "bg-red-100 text-red-700",
  formation: "bg-blue-100 text-blue-700",
  suspendu: "bg-gray-100 text-gray-600",
};
