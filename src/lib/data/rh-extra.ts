// ─── Recrutement ───────────────────────────────────────────────────────────
export type StatutPoste = "ouvert" | "en_cours" | "pourvu" | "suspendu";
export type StatutCandidat = "nouveau" | "cv_selectionne" | "entretien_rh" | "entretien_tech" | "offre" | "retenu" | "refuse";

export type Poste = {
  id: string;
  titre: string;
  filiale: string;
  departement: string;
  type: "CDI" | "CDD" | "Stage" | "Consultant";
  lieu: string;
  dateOuverture: string;
  dateCloture?: string;
  statut: StatutPoste;
  nbCandidatures: number;
  responsable: string;
  salaire?: string;
};

export type Candidat = {
  id: string;
  posteId: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  datePostulation: string;
  statut: StatutCandidat;
  source: string;
  note?: number;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const postes: Poste[] = [];

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const candidats: Candidat[] = [];

export const statutPosteColors: Record<StatutPoste, string> = {
  ouvert: "bg-emerald-100 text-emerald-700",
  en_cours: "bg-blue-100 text-blue-700",
  pourvu: "bg-gray-100 text-gray-500",
  suspendu: "bg-amber-100 text-amber-700",
};
export const statutPosteLabels: Record<StatutPoste, string> = {
  ouvert: "Ouvert",
  en_cours: "En cours",
  pourvu: "Pourvu",
  suspendu: "Suspendu",
};

export const statutCandidatColors: Record<StatutCandidat, string> = {
  nouveau: "bg-gray-100 text-gray-500",
  cv_selectionne: "bg-blue-100 text-blue-700",
  entretien_rh: "bg-violet-100 text-violet-700",
  entretien_tech: "bg-amber-100 text-amber-700",
  offre: "bg-orange-100 text-orange-700",
  retenu: "bg-emerald-100 text-emerald-700",
  refuse: "bg-red-100 text-red-500",
};
export const statutCandidatLabels: Record<StatutCandidat, string> = {
  nouveau: "Nouveau",
  cv_selectionne: "CV sélectionné",
  entretien_rh: "Entretien RH",
  entretien_tech: "Entretien Tech",
  offre: "Offre envoyée",
  retenu: "Retenu",
  refuse: "Refusé",
};

// ─── Bulletins de paie ─────────────────────────────────────────────────────
export type StatutBulletin = "brouillon" | "valide" | "envoye" | "archive";

export type BulletinPaie = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  filiale: string;
  poste: string;
  periode: string;
  salaireBrut: number;
  cotisations: number;
  salaireNet: number;
  statut: StatutBulletin;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const bulletins: BulletinPaie[] = [];

export const statutBulletinColors: Record<StatutBulletin, string> = {
  brouillon: "bg-gray-100 text-gray-500",
  valide: "bg-amber-100 text-amber-700",
  envoye: "bg-emerald-100 text-emerald-700",
  archive: "bg-blue-100 text-blue-600",
};
export const statutBulletinLabels: Record<StatutBulletin, string> = {
  brouillon: "Brouillon",
  valide: "Validé",
  envoye: "Envoyé",
  archive: "Archivé",
};

// ─── Formations ────────────────────────────────────────────────────────────
export type StatutFormation = "planifiee" | "en_cours" | "terminee" | "annulee";

export type Formation = {
  id: string;
  titre: string;
  categorie: string;
  formateur: string;
  lieu: string;
  dateDebut: string;
  dateFin: string;
  dureeJours: number;
  nbParticipants: number;
  maxParticipants: number;
  cout: number;
  filiale: string;
  statut: StatutFormation;
  certifiante: boolean;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const formations: Formation[] = [];

export const statutFormationColors: Record<StatutFormation, string> = {
  planifiee: "bg-blue-100 text-blue-700",
  en_cours: "bg-amber-100 text-amber-700",
  terminee: "bg-emerald-100 text-emerald-700",
  annulee: "bg-red-100 text-red-500",
};
export const statutFormationLabels: Record<StatutFormation, string> = {
  planifiee: "Planifiée",
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
};

// ─── Évaluations ───────────────────────────────────────────────────────────
export type StatutEval = "planifie" | "en_cours" | "finalise" | "valide";

export type Evaluation = {
  id: string;
  employe: string;
  matricule: string;
  filiale: string;
  poste: string;
  evaluateur: string;
  periode: string;
  dateEval: string;
  statut: StatutEval;
  noteGlobale: number;
  noteObjectifs: number;
  noteCompetences: number;
  noteComportement: number;
  commentaire: string;
  promotion: boolean;
};

/** Alimenté depuis l'API (GET /api/bootstrap) — voir src/lib/data/store.ts */
export const evaluations: Evaluation[] = [];

export const statutEvalColors: Record<StatutEval, string> = {
  planifie: "bg-gray-100 text-gray-500",
  en_cours: "bg-blue-100 text-blue-700",
  finalise: "bg-amber-100 text-amber-700",
  valide: "bg-emerald-100 text-emerald-700",
};
export const statutEvalLabels: Record<StatutEval, string> = {
  planifie: "Planifié",
  en_cours: "En cours",
  finalise: "Finalisé",
  valide: "Validé",
};
