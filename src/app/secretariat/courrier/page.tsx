"use client";

import { Inbox } from "lucide-react";
import { ResourcePage, Pill, fmtDate, opts } from "@/components/ui/ResourcePage";

const SENS = { entrant: "Entrant", sortant: "Sortant", interne: "Interne" };
const STATUTS = { recu: "Reçu", en_traitement: "En traitement", traite: "Traité", archive: "Archivé" };
const PRIO = { basse: "Basse", normale: "Normale", haute: "Haute", urgente: "Urgente" };

const statutMap: Record<string, [string, string]> = {
  recu: ["Reçu", "bg-blue-100 text-blue-700"],
  en_traitement: ["En traitement", "bg-amber-100 text-amber-700"],
  traite: ["Traité", "bg-emerald-100 text-emerald-700"],
  archive: ["Archivé", "bg-gray-100 text-gray-500"],
};
const prioMap: Record<string, [string, string]> = {
  basse: ["Basse", "bg-gray-100 text-gray-500"],
  normale: ["Normale", "bg-blue-50 text-blue-600"],
  haute: ["Haute", "bg-orange-100 text-orange-700"],
  urgente: ["Urgente", "bg-red-100 text-red-700"],
};
const sensMap: Record<string, [string, string]> = {
  entrant: ["↓ Entrant", "bg-emerald-50 text-emerald-700"],
  sortant: ["↑ Sortant", "bg-violet-50 text-violet-700"],
  interne: ["⇄ Interne", "bg-gray-100 text-gray-600"],
};

/** Registre du courrier : enregistrement, affectation et suivi du traitement. */
export default function CourrierPage() {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ResourcePage
      resource="courriers"
      module="secretariat"
      pageTitle="Secrétariat — Courrier"
      title="Registre du courrier"
      icon={Inbox}
      newLabel="Enregistrer un courrier"
      searchPlaceholder="Référence, objet, expéditeur…"
      kpis={(rows) => [
        { label: "À traiter", value: rows.filter((r) => r.statut === "recu").length, tone: "blue" },
        { label: "En traitement", value: rows.filter((r) => r.statut === "en_traitement").length, tone: "gold" },
        { label: "Urgents ouverts", value: rows.filter((r) => r.priorite === "urgente" && !["traite", "archive"].includes(String(r.statut))).length, tone: "red" },
        { label: "Échéance dépassée", value: rows.filter((r) => r.echeance && String(r.echeance) < today && !["traite", "archive"].includes(String(r.statut))).length, tone: "orange" },
      ]}
      filters={[
        { name: "sens", label: "Tous les sens", options: opts(SENS) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
        { name: "priorite", label: "Toutes priorités", options: opts(PRIO) },
      ]}
      defaults={{ sens: "entrant", priorite: "normale", statut: "recu", dateReception: today }}
      columns={[
        { key: "reference", label: "Réf.", render: (r) => <span className="font-mono text-xs">{String(r.reference)}</span> },
        { key: "sens", label: "Sens", render: (r) => <Pill value={r.sens} map={sensMap} /> },
        { key: "objet", label: "Objet", render: (r) => <span className="font-medium">{String(r.objet)}</span> },
        { key: "expediteur", label: "Expéditeur → Destinataire", className: "hidden md:table-cell", render: (r) => `${r.expediteur ?? "—"} → ${r.destinataire ?? "—"}` },
        { key: "dateReception", label: "Date", render: (r) => fmtDate(r.dateReception) },
        { key: "affecteA", label: "Affecté à", className: "hidden lg:table-cell" },
        { key: "priorite", label: "Priorité", render: (r) => <Pill value={r.priorite} map={prioMap} /> },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      fields={[
        { name: "sens", label: "Sens", type: "select", options: opts(SENS), required: true },
        { name: "type", label: "Type (lettre, facture, recommandé…)" },
        { name: "objet", label: "Objet", required: true, wide: true },
        { name: "expediteur", label: "Expéditeur" },
        { name: "destinataire", label: "Destinataire" },
        { name: "dateReception", label: "Date de réception / envoi", type: "date", required: true },
        { name: "echeance", label: "Échéance de traitement", type: "date" },
        { name: "priorite", label: "Priorité", type: "select", options: opts(PRIO) },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "affecteA", label: "Affecté à" },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "notes", label: "Notes / suite donnée", type: "textarea" },
      ]}
    />
  );
}
