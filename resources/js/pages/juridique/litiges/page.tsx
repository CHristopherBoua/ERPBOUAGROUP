"use client";

import { Gavel } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts } from "@/components/ui/ResourcePage";

const TYPES = { commercial: "Commercial", social: "Social", fiscal: "Fiscal", penal: "Pénal", administratif: "Administratif", autre: "Autre" };
const STATUTS = { ouvert: "Ouvert", en_cours: "En cours", audience: "Audience", jugement: "Jugement", clos: "Clos" };
const statutMap: Record<string, [string, string]> = {
  ouvert: ["Ouvert", "bg-blue-100 text-blue-700"],
  en_cours: ["En cours", "bg-amber-100 text-amber-700"],
  audience: ["Audience", "bg-violet-100 text-violet-700"],
  jugement: ["Jugement", "bg-orange-100 text-orange-700"],
  clos: ["Clos", "bg-gray-100 text-gray-500"],
};

export default function LitigesPage() {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ResourcePage
      resource="litiges"
      module="juridique"
      pageTitle="Juridique — Contentieux"
      title="Contentieux & précontentieux"
      icon={Gavel}
      newLabel="Ouvrir un dossier"
      kpis={(rows) => [
        { label: "Dossiers ouverts", value: rows.filter((r) => r.statut !== "clos").length, tone: "blue" },
        { label: "Audiences à venir", value: rows.filter((r) => r.statut !== "clos" && r.prochaineAudience && String(r.prochaineAudience) >= today).length, tone: "gold" },
        { label: "Montant en jeu", value: fmtMoney(rows.filter((r) => r.statut !== "clos").reduce((s, r) => s + (Number(r.montantEnJeu) || 0), 0)), tone: "red" },
        { label: "Dossiers clos", value: rows.filter((r) => r.statut === "clos").length, tone: "green" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "commercial", statut: "ouvert" }}
      columns={[
        { key: "reference", label: "Réf.", render: (r) => <span className="font-mono text-xs">{String(r.reference)}</span> },
        { key: "titre", label: "Affaire", render: (r) => <span className="font-medium">{String(r.titre)}</span> },
        { key: "type", label: "Nature", render: (r) => TYPES[r.type as keyof typeof TYPES] ?? String(r.type) },
        { key: "partieAdverse", label: "Partie adverse", className: "hidden md:table-cell" },
        { key: "juridiction", label: "Juridiction", className: "hidden lg:table-cell" },
        { key: "montantEnJeu", label: "En jeu", className: "hidden md:table-cell", render: (r) => fmtMoney(r.montantEnJeu) },
        { key: "prochaineAudience", label: "Prochaine audience", render: (r) => fmtDate(r.prochaineAudience) },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      fields={[
        { name: "reference", label: "Référence", required: true },
        { name: "type", label: "Nature", type: "select", options: opts(TYPES) },
        { name: "titre", label: "Intitulé de l'affaire", required: true, wide: true },
        { name: "partieAdverse", label: "Partie adverse" },
        { name: "avocat", label: "Avocat / cabinet" },
        { name: "juridiction", label: "Juridiction" },
        { name: "montantEnJeu", label: "Montant en jeu (FCFA)", type: "number" },
        { name: "prochaineAudience", label: "Prochaine audience", type: "date" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "filiale", label: "Filiale concernée", type: "filiale" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
    />
  );
}
