export type TypeContact = "client" | "prospect";
export type StatutPipeline = "actif" | "inactif" | "perdu" | "chaud";
export type EtapePipeline = "prospection" | "qualification" | "proposition" | "negociation" | "closing" | "gagne" | "perdu";
export type StatutDevis = "brouillon" | "envoye" | "accepte" | "refuse" | "expire";
export type StatutCommission = "en_cours" | "validee" | "payee";

export type Client = {
  id: string;
  nom: string;
  type: TypeContact;
  secteur: string;
  filiale: string;
  caAnnuel: number;
  statutCrm: StatutPipeline;
  contact: string;
  email: string;
  telephone: string;
  ville: string;
  pays: string;
  dateCreation: string;
  commercial: string;
  nbOpportunites: number;
};

export type Opportunite = {
  id: string;
  titre: string;
  client: string;
  valeur: number;
  probabilite: number;
  etape: EtapePipeline;
  filiale: string;
  commercial: string;
  dateCreation: string;
  dateCloturePrevue: string;
  description: string;
};

export type LigneDevis = {
  designation: string;
  quantite: number;
  prixUnitaire: number;
  total: number;
};

export type Devis = {
  id: string;
  numero: string;
  client: string;
  date: string;
  dateValidite: string;
  montantHT: number;
  tva: number;
  montantTTC: number;
  statut: StatutDevis;
  commercial: string;
  filiale: string;
  objet: string;
};

export type Produit = {
  id: string;
  reference: string;
  nom: string;
  categorie: string;
  prixUnitaire: number;
  unite: string;
  stock: number;
  filiale: string;
  actif: boolean;
  description: string;
};

export type Commission = {
  id: string;
  commercial: string;
  filiale: string;
  periode: string;
  caRealise: number;
  caObjectif: number;
  taux: number;
  montant: number;
  statut: StatutCommission;
  avatar?: string;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const clients: Client[] = [];

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const opportunites: Opportunite[] = [];

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const devis: Devis[] = [];

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const produits: Produit[] = [];

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const commissions: Commission[] = [];

export const statutCrmColors: Record<StatutPipeline, string> = {
  actif: "bg-emerald-100 text-emerald-700",
  chaud: "bg-amber-100 text-amber-700",
  inactif: "bg-gray-100 text-gray-500",
  perdu: "bg-red-100 text-red-600",
};
export const statutCrmLabels: Record<StatutPipeline, string> = {
  actif: "Client actif",
  chaud: "Prospect chaud",
  inactif: "Inactif",
  perdu: "Perdu",
};

export const etapeColors: Record<EtapePipeline, string> = {
  prospection: "bg-gray-100 text-gray-600",
  qualification: "bg-blue-100 text-blue-700",
  proposition: "bg-violet-100 text-violet-700",
  negociation: "bg-amber-100 text-amber-700",
  closing: "bg-orange-100 text-orange-700",
  gagne: "bg-emerald-100 text-emerald-700",
  perdu: "bg-red-100 text-red-600",
};
export const etapeLabels: Record<EtapePipeline, string> = {
  prospection: "Prospection",
  qualification: "Qualification",
  proposition: "Proposition",
  negociation: "Négociation",
  closing: "Closing",
  gagne: "Gagné",
  perdu: "Perdu",
};

export const statutDevisColors: Record<StatutDevis, string> = {
  brouillon: "bg-gray-100 text-gray-500",
  envoye: "bg-blue-100 text-blue-700",
  accepte: "bg-emerald-100 text-emerald-700",
  refuse: "bg-red-100 text-red-600",
  expire: "bg-amber-100 text-amber-700",
};
export const statutDevisLabels: Record<StatutDevis, string> = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  accepte: "Accepté",
  refuse: "Refusé",
  expire: "Expiré",
};

export const statutCommissionColors: Record<StatutCommission, string> = {
  en_cours: "bg-blue-100 text-blue-700",
  validee: "bg-amber-100 text-amber-700",
  payee: "bg-emerald-100 text-emerald-700",
};
export const statutCommissionLabels: Record<StatutCommission, string> = {
  en_cours: "En cours",
  validee: "Validée",
  payee: "Payée",
};

export function formatMontantCom(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Mrd FCFA`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} M FCFA`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)} K FCFA`;
  return `${n.toLocaleString("fr-FR")} FCFA`;
}
