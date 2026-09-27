const M = 1_000_000;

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

export const evolutionMensuelle: MoisEvolution[] = [
  { mois: "Oct 2024", label: "Oct 24", ca: 1820*M, depenses: 1190*M, atteints: 12, partiels: 7, nonAtteints: 4, tauxMoyen: 71, objectif: 1900*M },
  { mois: "Nov 2024", label: "Nov 24", ca: 1780*M, depenses: 1160*M, atteints: 10, partiels: 8, nonAtteints: 5, tauxMoyen: 67, objectif: 1850*M },
  { mois: "Déc 2024", label: "Déc 24", ca: 2100*M, depenses: 1310*M, atteints: 14, partiels: 6, nonAtteints: 3, tauxMoyen: 78, objectif: 2000*M },
  { mois: "Jan 2025", label: "Jan 25", ca: 1650*M, depenses: 1100*M, atteints: 8,  partiels: 7, nonAtteints: 6, tauxMoyen: 62, objectif: 1800*M },
  { mois: "Fév 2025", label: "Fév 25", ca: 1720*M, depenses: 1120*M, atteints: 9,  partiels: 8, nonAtteints: 5, tauxMoyen: 65, objectif: 1800*M },
  { mois: "Mar 2025", label: "Mar 25", ca: 1850*M, depenses: 1180*M, atteints: 11, partiels: 7, nonAtteints: 4, tauxMoyen: 70, objectif: 1950*M },
  { mois: "Avr 2025", label: "Avr 25", ca: 1920*M, depenses: 1210*M, atteints: 12, partiels: 8, nonAtteints: 3, tauxMoyen: 73, objectif: 1950*M },
  { mois: "Mai 2025", label: "Mai 25", ca: 2050*M, depenses: 1270*M, atteints: 13, partiels: 6, nonAtteints: 4, tauxMoyen: 74, objectif: 2100*M },
  { mois: "Jun 2025", label: "Jun 25", ca: 2180*M, depenses: 1320*M, atteints: 14, partiels: 7, nonAtteints: 2, tauxMoyen: 79, objectif: 2100*M },
  { mois: "Jul 2025", label: "Jul 25", ca: 1980*M, depenses: 1250*M, atteints: 11, partiels: 8, nonAtteints: 4, tauxMoyen: 70, objectif: 2100*M },
  { mois: "Aoû 2025", label: "Aoû 25", ca: 2100*M, depenses: 1290*M, atteints: 12, partiels: 7, nonAtteints: 4, tauxMoyen: 72, objectif: 2200*M },
  { mois: "Sep 2025", label: "Sep 25", ca: 2220*M, depenses: 1340*M, atteints: 13, partiels: 8, nonAtteints: 3, tauxMoyen: 74, objectif: 2200*M },
  { mois: "Oct 2025", label: "Oct 25", ca: 2150*M, depenses: 1320*M, atteints: 12, partiels: 7, nonAtteints: 4, tauxMoyen: 72, objectif: 2300*M },
  { mois: "Nov 2025", label: "Nov 25", ca: 2290*M, depenses: 1380*M, atteints: 14, partiels: 6, nonAtteints: 3, tauxMoyen: 76, objectif: 2300*M },
  { mois: "Déc 2025", label: "Déc 25", ca: 2580*M, depenses: 1490*M, atteints: 16, partiels: 5, nonAtteints: 2, tauxMoyen: 83, objectif: 2400*M },
  { mois: "Jan 2026", label: "Jan 26", ca: 2050*M, depenses: 1290*M, atteints: 10, partiels: 7, nonAtteints: 5, tauxMoyen: 68, objectif: 2300*M },
  { mois: "Fév 2026", label: "Fév 26", ca: 2120*M, depenses: 1310*M, atteints: 11, partiels: 8, nonAtteints: 4, tauxMoyen: 70, objectif: 2300*M },
  { mois: "Mar 2026", label: "Mar 26", ca: 2280*M, depenses: 1380*M, atteints: 13, partiels: 7, nonAtteints: 3, tauxMoyen: 74, objectif: 2400*M },
  { mois: "Avr 2026", label: "Avr 26", ca: 2180*M, depenses: 1350*M, atteints: 12, partiels: 8, nonAtteints: 4, tauxMoyen: 71, objectif: 2400*M },
  { mois: "Mai 2026", label: "Mai 26", ca: 2350*M, depenses: 1410*M, atteints: 14, partiels: 6, nonAtteints: 3, tauxMoyen: 77, objectif: 2450*M },
  { mois: "Jun 2026", label: "Jun 26", ca: 2420*M, depenses: 1450*M, atteints: 15, partiels: 7, nonAtteints: 2, tauxMoyen: 79, objectif: 2450*M },
  { mois: "Jul 2026", label: "Jul 26", ca: 2290*M, depenses: 1400*M, atteints: 13, partiels: 7, nonAtteints: 4, tauxMoyen: 74, objectif: 2475*M },
  { mois: "Aoû 2026", label: "Aoû 26", ca: 2380*M, depenses: 1430*M, atteints: 14, partiels: 6, nonAtteints: 3, tauxMoyen: 76, objectif: 2475*M },
  { mois: "Sep 2026", label: "Sep 26", ca: 2475*M, depenses: 1480*M, atteints: 15, partiels: 7, nonAtteints: 2, tauxMoyen: 79, objectif: 2475*M },
];

export type FilialeJour = {
  nom: string;
  entrees: number;
  caMois: number;
  depensesMois: number;
  visiteurs: number;
  clients: number;
  color: string;
};

export const filialesJour: FilialeJour[] = [
  { nom: "BOUA Group (Siège)", entrees: 12_500_000,  caMois: 150_000_000, depensesMois: 280_000_000, visiteurs: 8,  clients: 3,  color: "#DC5E13" },
  { nom: "Distribution",        entrees: 45_000_000,  caMois: 820_000_000, depensesMois: 490_000_000, visiteurs: 45, clients: 28, color: "#D4A017" },
  { nom: "Technologies & Digital", entrees: 18_000_000, caMois: 385_000_000, depensesMois: 195_000_000, visiteurs: 22, clients: 14, color: "#1565C0" },
  { nom: "Fintech",             entrees: 28_000_000,  caMois: 420_000_000, depensesMois: 210_000_000, visiteurs: 18, clients: 11, color: "#00897B" },
  { nom: "Industrie",           entrees: 35_000_000,  caMois: 380_000_000, depensesMois: 185_000_000, visiteurs: 12, clients: 8,  color: "#6A1B9A" },
  { nom: "Stratégie & Influence", entrees: 15_000_000, caMois: 320_000_000, depensesMois: 120_000_000, visiteurs: 15, clients: 9,  color: "#C62828" },
];

export const entreesDuJour    = filialesJour.reduce((s, f) => s + f.entrees, 0);   // 153_500_000
export const visiteursTotaux  = filialesJour.reduce((s, f) => s + f.visiteurs, 0); // 120
export const clientsTotaux    = filialesJour.reduce((s, f) => s + f.clients, 0);   // 73
