"use client";

import { Receipt } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts } from "@/components/ui/ResourcePage";
import { factures } from "@/lib/data/finance";
import { clients } from "@/lib/data/commercial";

const MODES = { virement: "Virement", cheque: "Chèque", especes: "Espèces", mobile_money: "Mobile money", compensation: "Compensation" };
const STATUTS = { valide: "Validé", en_attente: "En attente", annule: "Annulé" };
const statutMap: Record<string, [string, string]> = {
  valide: ["Validé", "bg-emerald-100 text-emerald-700"],
  en_attente: ["En attente", "bg-amber-100 text-amber-700"],
  annule: ["Annulé", "bg-gray-100 text-gray-500"],
};

/**
 * Reçus de paiement. Un reçu validé rattaché à une facture diminue automatiquement
 * son solde restant (la facture passe en « Partiel » ou « Payée »).
 */
export default function RecusPage() {
  const ouvertes = factures.filter((f) => f.soldeRestant > 0 && !["brouillon", "annulee"].includes(f.statut));
  const mois = new Date().toISOString().slice(0, 7);

  return (
    <ResourcePage
      resource="paiements"
      module="finance"
      pageTitle="Finance — Reçus de paiement"
      title="Reçus de paiement"
      icon={Receipt}
      newLabel="Enregistrer un paiement"
      searchPlaceholder="N° de reçu, facture, référence…"
      kpis={(rows) => {
        const valides = rows.filter((r) => r.statut === "valide");
        return [
          { label: "Encaissé ce mois", value: fmtMoney(valides.filter((r) => String(r.dateReglement ?? r.dateEmission).startsWith(mois)).reduce((s, r) => s + Number(r.montantTTC), 0)), tone: "green" },
          { label: "Total encaissé", value: fmtMoney(valides.reduce((s, r) => s + Number(r.montantTTC), 0)), tone: "orange" },
          { label: "Reçus en attente", value: rows.filter((r) => r.statut === "en_attente").length, tone: "gold" },
          { label: "Factures restant à encaisser", value: fmtMoney(ouvertes.reduce((s, f) => s + f.soldeRestant, 0)), tone: "blue" },
        ];
      }}
      filters={[
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
        { name: "modeReglement", label: "Tous les modes", options: opts(MODES) },
      ]}
      defaults={{ statut: "valide", modeReglement: "virement", dateEmission: new Date().toISOString().slice(0, 10), dateReglement: new Date().toISOString().slice(0, 10) }}
      columns={[
        { key: "numero", label: "N° reçu", render: (r) => <span className="font-mono text-xs">{String(r.numero)}</span> },
        { key: "client", label: "Client", render: (r) => <span><span className="font-medium">{String(r.client ?? "—")}</span><span className="block text-xs text-[color:var(--color-muted)]">Facture {String(r.refFacture ?? "—")}</span></span> },
        { key: "dateReglement", label: "Réglé le", render: (r) => fmtDate(r.dateReglement ?? r.dateEmission) },
        { key: "modeReglement", label: "Mode", className: "hidden md:table-cell", render: (r) => MODES[r.modeReglement as keyof typeof MODES] ?? String(r.modeReglement) },
        { key: "reference", label: "Référence", className: "hidden lg:table-cell", render: (r) => <span className="font-mono text-xs">{String(r.reference ?? "—")}</span> },
        { key: "filiale", label: "Filiale", className: "hidden xl:table-cell" },
        { key: "montantTTC", label: "Montant TTC", render: (r) => <span className="font-semibold whitespace-nowrap">{fmtMoney(r.montantTTC)}</span> },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      fields={[
        {
          name: "factureId", label: "Facture réglée", type: "select", wide: true,
          options: ouvertes.map((f) => ({ value: f.id, label: `${f.numero} — ${f.client} — reste ${fmtMoney(f.soldeRestant)}` })),
        },
        { name: "client", label: "Client (si pas de facture)", type: "select", options: clients.map((c) => ({ value: c.nom, label: c.nom })) },
        { name: "montantTTC", label: "Montant reçu TTC (FCFA)", type: "number", required: true },
        { name: "tva", label: "Dont TVA", type: "number" },
        { name: "modeReglement", label: "Mode de règlement", type: "select", options: opts(MODES), required: true },
        { name: "reference", label: "Référence (virement, chèque…)" },
        { name: "dateEmission", label: "Date d'émission", type: "date" },
        { name: "dateReglement", label: "Date de règlement", type: "date" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "emetteur", label: "Émis par" },
        { name: "filiale", label: "Filiale", type: "filiale" },
      ]}
    />
  );
}
