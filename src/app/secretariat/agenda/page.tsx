"use client";

import { CalendarClock, Video } from "lucide-react";
import { ResourcePage, Pill, fmtDateTime, opts, type Row } from "@/components/ui/ResourcePage";
import { api, ApiError } from "@/lib/api";

/** Crée la séance dans le journal des appels (salle privée générée côté serveur) puis l'ouvre. */
async function ouvrirVisio(r: Row) {
  const w = window.open("", "_blank");
  try {
    const res = await api<{ data: { lienVisio: string } }>("appels", {
      method: "POST",
      body: {
        direction: "sortant",
        canal: "visio",
        statut: "en_cours",
        contactNom: String(r.titre),
        objet: String(r.titre),
        debut: new Date().toISOString().slice(0, 19),
        participants: r.participants ?? [],
      },
    });
    if (w) w.location.href = res.data.lienVisio;
  } catch (e) {
    w?.close();
    alert(e instanceof ApiError ? e.firstMessage : "Impossible de lancer la visio");
  }
}

const TYPES = { reunion: "Réunion", rendez_vous: "Rendez-vous", deplacement: "Déplacement", visio: "Visioconférence", autre: "Autre" };
const STATUTS = { planifie: "Planifié", confirme: "Confirmé", annule: "Annulé", termine: "Terminé" };
const statutMap: Record<string, [string, string]> = {
  planifie: ["Planifié", "bg-blue-100 text-blue-700"],
  confirme: ["Confirmé", "bg-emerald-100 text-emerald-700"],
  annule: ["Annulé", "bg-gray-100 text-gray-500"],
  termine: ["Terminé", "bg-gray-100 text-gray-600"],
};

export default function AgendaPage() {
  const now = new Date();
  const inDays = (d: number) => new Date(now.getTime() + d * 86400000).toISOString();
  return (
    <ResourcePage
      resource="rendez-vous"
      module="secretariat"
      pageTitle="Secrétariat — Agenda"
      title="Agenda de la direction"
      icon={CalendarClock}
      newLabel="Planifier"
      kpis={(rows) => [
        { label: "Aujourd'hui", value: rows.filter((r) => String(r.debut).slice(0, 10) === now.toISOString().slice(0, 10)).length, tone: "orange" },
        { label: "7 prochains jours", value: rows.filter((r) => String(r.debut) >= now.toISOString() && String(r.debut) <= inDays(7)).length, tone: "blue" },
        { label: "À confirmer", value: rows.filter((r) => r.statut === "planifie").length, tone: "gold" },
        { label: "Visioconférences", value: rows.filter((r) => r.type === "visio").length, tone: "green" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "reunion", statut: "planifie" }}
      columns={[
        { key: "debut", label: "Date & heure", render: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.debut)}</span> },
        { key: "titre", label: "Objet", render: (r) => <span className="font-medium">{String(r.titre)}</span> },
        { key: "type", label: "Type", render: (r) => TYPES[r.type as keyof typeof TYPES] ?? String(r.type) },
        { key: "lieu", label: "Lieu", className: "hidden md:table-cell" },
        { key: "participants", label: "Participants", className: "hidden lg:table-cell", render: (r) => (Array.isArray(r.participants) ? r.participants.join(", ") : "—") },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      rowActions={(r) =>
        r.type === "visio" ? (
          <button
            onClick={() => ouvrirVisio(r)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--color-primary)] hover:underline"
          >
            <Video size={13} /> Lancer la visio
          </button>
        ) : null
      }
      fields={[
        { name: "titre", label: "Objet", required: true, wide: true },
        { name: "type", label: "Type", type: "select", options: opts(TYPES) },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "debut", label: "Début", type: "datetime", required: true },
        { name: "fin", label: "Fin", type: "datetime" },
        { name: "lieu", label: "Lieu", wide: true },
        { name: "participants", label: "Participants", type: "tags", wide: true },
        { name: "notes", label: "Ordre du jour / notes", type: "textarea" },
      ]}
    />
  );
}
