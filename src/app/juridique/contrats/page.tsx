"use client";

import { Scale, ChevronRight } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts, type Row } from "@/components/ui/ResourcePage";
import { clients } from "@/lib/data/commercial";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";

const TYPES = {
  commercial: "Commercial", prestation: "Prestation de services", travail: "Contrat de travail", bail: "Bail",
  partenariat: "Partenariat", confidentialite: "Confidentialité (NDA)", licence: "Licence", fourniture: "Fourniture", autre: "Autre",
};
const ETAPES = ["brouillon", "revue", "negociation", "signature", "actif"] as const;
const STATUTS = { brouillon: "Brouillon", revue: "Revue juridique", negociation: "Négociation", signature: "En signature", actif: "Actif", expire: "Expiré", resilie: "Résilié" };
const statutMap: Record<string, [string, string]> = {
  brouillon: ["Brouillon", "bg-gray-100 text-gray-600"],
  revue: ["Revue juridique", "bg-blue-100 text-blue-700"],
  negociation: ["Négociation", "bg-amber-100 text-amber-700"],
  signature: ["En signature", "bg-violet-100 text-violet-700"],
  actif: ["Actif", "bg-emerald-100 text-emerald-700"],
  expire: ["Expiré", "bg-red-100 text-red-700"],
  resilie: ["Résilié", "bg-gray-200 text-gray-500"],
};

function Echeance({ r }: { r: Row }) {
  const j = r.joursRestants as number | null;
  if (j === null || j === undefined) return <span className="text-[color:var(--color-muted)]">—</span>;
  const cls = j < 0 ? "text-red-600 font-semibold" : j <= 30 ? "text-amber-600 font-semibold" : "text-[color:var(--color-muted)]";
  return (
    <span className={cls}>
      {fmtDate(r.dateFin)}
      <span className="block text-xs">{j < 0 ? `expiré depuis ${-j} j` : `dans ${j} j`}</span>
    </span>
  );
}

/** Workflow : brouillon → revue → négociation → signature → actif. */
function Workflow({ r }: { r: Row }) {
  const idx = ETAPES.indexOf(r.statut as (typeof ETAPES)[number]);
  const avancer = async (statut: string) => {
    const commentaire = prompt(`Passer le contrat en « ${STATUTS[statut as keyof typeof STATUTS]} ». Commentaire (facultatif) :`);
    if (commentaire === null) return;
    try {
      await api(`contrats/${r.id}/statut`, { method: "POST", body: { statut, commentaire } });
      window.location.reload();
    } catch (e) {
      alert(e instanceof ApiError ? e.firstMessage : "Action impossible");
    }
  };
  const historique = (r.historique as { statut: string; date: string; par?: string; commentaire?: string }[] | null) ?? [];

  return (
    <div className="border-t border-[color:var(--color-border)] pt-4 space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-muted)] mb-2">Traitement du contrat</p>
        <div className="flex flex-wrap items-center gap-1">
          {ETAPES.map((e, i) => (
            <span key={e} className="flex items-center gap-1">
              <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium", i <= idx ? "bg-[color:var(--color-primary)] text-white" : "bg-gray-100 text-gray-500")}>
                {STATUTS[e]}
              </span>
              {i < ETAPES.length - 1 && <ChevronRight size={12} className="text-gray-300" />}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {idx >= 0 && idx < ETAPES.length - 1 && (
            <button type="button" onClick={() => avancer(ETAPES[idx + 1])} className="px-3 py-1.5 rounded-lg bg-[color:var(--color-primary)] text-white text-xs font-medium">
              Passer à « {STATUTS[ETAPES[idx + 1]]} »
            </button>
          )}
          {r.statut === "actif" && (
            <button type="button" onClick={() => avancer("resilie")} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-medium">Résilier</button>
          )}
        </div>
      </div>
      {historique.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-muted)] mb-2">Historique</p>
          <ol className="space-y-1.5 text-xs">
            {[...historique].reverse().map((h, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[color:var(--color-muted)] whitespace-nowrap">{new Date(h.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                <span><b>{STATUTS[h.statut as keyof typeof STATUTS] ?? h.statut}</b>{h.par && ` — ${h.par}`}{h.commentaire && ` : ${h.commentaire}`}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function ContratsPage() {
  return (
    <ResourcePage
      resource="contrats"
      module="juridique"
      pageTitle="Juridique — Contrats"
      title="Gestion des contrats"
      icon={Scale}
      newLabel="Nouveau contrat"
      searchPlaceholder="Référence, intitulé, partie…"
      kpis={(rows) => [
        { label: "Contrats actifs", value: rows.filter((r) => r.statut === "actif").length, tone: "green" },
        { label: "En cours de traitement", value: rows.filter((r) => ["brouillon", "revue", "negociation", "signature"].includes(String(r.statut))).length, tone: "blue" },
        { label: "Échéance < 60 jours", value: rows.filter((r) => r.statut === "actif" && typeof r.joursRestants === "number" && r.joursRestants >= 0 && r.joursRestants <= 60).length, tone: "gold" },
        { label: "Valeur des contrats actifs", value: fmtMoney(rows.filter((r) => r.statut === "actif").reduce((s, r) => s + (Number(r.montant) || 0), 0)), tone: "orange" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "commercial", statut: "brouillon", devise: "FCFA", preavisJours: 30, renouvellementAuto: false }}
      columns={[
        { key: "reference", label: "Réf.", render: (r) => <span className="font-mono text-xs">{String(r.reference)}</span> },
        { key: "titre", label: "Intitulé", render: (r) => <span><span className="font-medium">{String(r.titre)}</span><span className="block text-xs text-[color:var(--color-muted)]">{TYPES[r.type as keyof typeof TYPES] ?? String(r.type)}</span></span> },
        { key: "partie", label: "Cocontractant" },
        { key: "filiale", label: "Filiale", className: "hidden lg:table-cell" },
        { key: "montant", label: "Montant", className: "hidden md:table-cell", render: (r) => fmtMoney(r.montant, String(r.devise ?? "FCFA")) },
        { key: "dateFin", label: "Échéance", render: (r) => <Echeance r={r} /> },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      editExtra={(r) => <Workflow r={r} />}
      fields={[
        { name: "reference", label: "Référence", required: true, placeholder: "CT-2026-007" },
        { name: "type", label: "Type de contrat", type: "select", options: opts(TYPES), required: true },
        { name: "titre", label: "Intitulé", required: true, wide: true },
        { name: "partie", label: "Cocontractant", required: true },
        { name: "client", label: "Client lié (CRM)", type: "select", options: clients.map((c) => ({ value: c.nom, label: c.nom })) },
        { name: "filiale", label: "Filiale signataire", type: "filiale" },
        { name: "responsable", label: "Responsable du dossier" },
        { name: "montant", label: "Montant", type: "number" },
        { name: "devise", label: "Devise" },
        { name: "dateSignature", label: "Date de signature", type: "date" },
        { name: "dateDebut", label: "Date d'effet", type: "date" },
        { name: "dateFin", label: "Date d'échéance", type: "date" },
        { name: "preavisJours", label: "Préavis (jours)", type: "number" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "renouvellementAuto", label: "Renouvellement par tacite reconduction", type: "checkbox" },
        { name: "clauses", label: "Clauses clés", type: "tags", wide: true },
        { name: "notes", label: "Notes juridiques", type: "textarea" },
      ]}
    />
  );
}
