"use client";

import { useState } from "react";
import { LifeBuoy, Send, Lock } from "lucide-react";
import { ResourcePage, Pill, fmtDateTime, opts, type Row } from "@/components/ui/ResourcePage";
import { inputClass, btnPrimary } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";

const CATEGORIES = {
  materiel: "Matériel", logiciel: "Logiciel", reseau: "Réseau / VPN", messagerie: "Messagerie", acces: "Accès & comptes",
  impression: "Impression", telephonie: "Téléphonie", securite: "Sécurité", autre: "Autre",
};
const PRIORITES = { basse: "Basse", normale: "Normale", haute: "Haute", critique: "Critique" };
const STATUTS = { ouvert: "Ouvert", en_cours: "En cours", en_attente: "En attente", resolu: "Résolu", ferme: "Fermé" };
const prioMap: Record<string, [string, string]> = {
  basse: ["Basse", "bg-gray-100 text-gray-500"],
  normale: ["Normale", "bg-blue-50 text-blue-600"],
  haute: ["Haute", "bg-orange-100 text-orange-700"],
  critique: ["Critique", "bg-red-600 text-white"],
};
const statutMap: Record<string, [string, string]> = {
  ouvert: ["Ouvert", "bg-blue-100 text-blue-700"],
  en_cours: ["En cours", "bg-violet-100 text-violet-700"],
  en_attente: ["En attente", "bg-amber-100 text-amber-700"],
  resolu: ["Résolu", "bg-emerald-100 text-emerald-700"],
  ferme: ["Fermé", "bg-gray-100 text-gray-500"],
};

type Commentaire = { id: number; contenu: string; interne: boolean; auteur: string | null; createdAt: string };

function TicketThread({ r }: { r: Row }) {
  const { data, reload } = useApi<{ data: { commentaires: Commentaire[] } }>(`tickets/${r.id}/detail`);
  const { data: techs } = useApi<{ data: { id: number; name: string }[] }>("techniciens");
  const [texte, setTexte] = useState("");
  const [interne, setInterne] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const envoyer = async () => {
    if (!texte.trim()) return;
    try {
      await api(`tickets/${r.id}/commentaires`, { method: "POST", body: { contenu: texte, interne } });
      setTexte("");
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Envoi impossible");
    }
  };

  const assigner = async (id: string) => {
    try {
      await api(`tickets/${r.id}/assigner`, { method: "POST", body: { assigneId: id ? Number(id) : null } });
      window.location.reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Affectation impossible");
    }
  };

  return (
    <div className="border-t border-[color:var(--color-border)] pt-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[color:var(--color-muted)]">
        <span>Réf. <b className="text-[color:var(--color-foreground)]">{String(r.reference)}</b></span>
        <span>Demandeur : {String(r.demandeur ?? "—")}</span>
        <span className={r.slaDepasse ? "text-red-600 font-semibold" : ""}>SLA : {fmtDateTime(r.echeanceSla)}{r.slaDepasse ? " (dépassé)" : ""}</span>
        <label className="flex items-center gap-1 ml-auto">
          Technicien :
          <select className="border border-[color:var(--color-border)] rounded px-1 py-0.5" value={String(r.assigneId ?? "")} onChange={(e) => assigner(e.target.value)}>
            <option value="">Non assigné</option>
            {techs?.data.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      </div>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {data?.data.commentaires.length === 0 && <p className="text-sm text-[color:var(--color-muted)]">Aucun échange pour le moment.</p>}
        {data?.data.commentaires.map((c) => (
          <div key={c.id} className={c.interne ? "bg-amber-50 border border-amber-200 rounded-lg p-2.5" : "bg-gray-50 rounded-lg p-2.5"}>
            <p className="text-xs text-[color:var(--color-muted)] mb-1 flex items-center gap-1">
              {c.interne && <Lock size={10} />} <b>{c.auteur ?? "Système"}</b> · {fmtDateTime(c.createdAt)}
            </p>
            <p className="text-sm whitespace-pre-wrap">{c.contenu}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2 items-start">
        <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={2} placeholder="Répondre ou ajouter une note…" className={inputClass} />
        <button type="button" onClick={envoyer} className={btnPrimary}><Send size={14} /></button>
      </div>
      <label className="flex items-center gap-2 text-xs text-[color:var(--color-muted)]">
        <input type="checkbox" checked={interne} onChange={(e) => setInterne(e.target.checked)} className="accent-[color:var(--color-primary)]" />
        Note interne (non visible par le demandeur)
      </label>
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}

export default function TicketsPage() {
  return (
    <ResourcePage
      resource="tickets"
      module="support_it"
      pageTitle="Support informatique — Tickets"
      title="Gestion des incidents informatiques"
      icon={LifeBuoy}
      newLabel="Nouveau ticket"
      searchPlaceholder="Référence, titre, description…"
      kpis={(rows) => {
        const ouverts = rows.filter((r) => !["resolu", "ferme"].includes(String(r.statut)));
        return [
          { label: "Tickets ouverts", value: ouverts.length, tone: "blue" },
          { label: "Critiques", value: ouverts.filter((r) => r.priorite === "critique").length, tone: "red" },
          { label: "SLA dépassé", value: ouverts.filter((r) => r.slaDepasse).length, tone: "gold" },
          { label: "Non assignés", value: ouverts.filter((r) => !r.assigneId).length, tone: "orange" },
        ];
      }}
      filters={[
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
        { name: "priorite", label: "Toutes priorités", options: opts(PRIORITES) },
        { name: "categorie", label: "Toutes catégories", options: opts(CATEGORIES) },
      ]}
      defaults={{ categorie: "materiel", priorite: "normale", statut: "ouvert" }}
      columns={[
        { key: "reference", label: "Réf.", render: (r) => <span className="font-mono text-xs">{String(r.reference)}</span> },
        { key: "titre", label: "Incident", render: (r) => <span><span className="font-medium">{String(r.titre)}</span><span className="block text-xs text-[color:var(--color-muted)]">{CATEGORIES[r.categorie as keyof typeof CATEGORIES]}</span></span> },
        { key: "demandeur", label: "Demandeur", className: "hidden md:table-cell" },
        { key: "assigne", label: "Technicien", className: "hidden md:table-cell", render: (r) => String(r.assigne ?? "—") },
        { key: "createdAt", label: "Ouvert le", className: "hidden lg:table-cell", render: (r) => fmtDateTime(r.createdAt) },
        { key: "echeanceSla", label: "SLA", render: (r) => <span className={r.slaDepasse && !["resolu", "ferme"].includes(String(r.statut)) ? "text-red-600 font-semibold" : ""}>{fmtDateTime(r.echeanceSla)}</span> },
        { key: "priorite", label: "Priorité", render: (r) => <Pill value={r.priorite} map={prioMap} /> },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      editExtra={(r) => <TicketThread r={r} />}
      fields={[
        { name: "titre", label: "Titre", required: true, wide: true },
        { name: "categorie", label: "Catégorie", type: "select", options: opts(CATEGORIES) },
        { name: "priorite", label: "Priorité", type: "select", options: opts(PRIORITES) },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "description", label: "Description du problème", type: "textarea" },
        { name: "resolution", label: "Résolution apportée", type: "textarea" },
      ]}
    />
  );
}
