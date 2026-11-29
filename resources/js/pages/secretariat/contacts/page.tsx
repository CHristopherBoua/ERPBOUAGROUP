"use client";

import { Contact, Phone, Mail } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts, type Row } from "@/components/ui/ResourcePage";

const TYPES = { client: "Client", prospect: "Prospect", partenaire: "Partenaire", fournisseur: "Fournisseur" };
const typeColors: Record<string, [string, string]> = {
  client: ["Client", "bg-emerald-100 text-emerald-700"],
  prospect: ["Prospect", "bg-blue-100 text-blue-700"],
  partenaire: ["Partenaire", "bg-violet-100 text-violet-700"],
  fournisseur: ["Fournisseur", "bg-amber-100 text-amber-700"],
};
const STATUTS = { actif: "Actif", chaud: "Prospect chaud", inactif: "Inactif", perdu: "Perdu" };

/** Base de données des contacts : enregistrement des clients, prospects, partenaires. */
export default function ContactsPage() {
  return (
    <ResourcePage
      resource="clients"
      module="secretariat"
      pageTitle="Secrétariat — Contacts"
      title="Base de contacts clients & prospects"
      icon={Contact}
      newLabel="Enregistrer un contact"
      searchPlaceholder="Nom, contact, e-mail, téléphone…"
      subtitle={(rows) => `${rows.filter((r) => r.type === "client").length} clients · ${rows.filter((r) => r.type === "prospect").length} prospects · ${rows.length} contacts`}
      kpis={(rows) => [
        { label: "Clients", value: rows.filter((r) => r.type === "client").length, tone: "green" },
        { label: "Prospects", value: rows.filter((r) => r.type === "prospect").length, tone: "blue" },
        { label: "Prospects chauds", value: rows.filter((r) => r.statutCrm === "chaud").length, tone: "gold" },
        { label: "Joignables par mailing", value: rows.filter((r) => r.accepteMailing && r.email).length, tone: "orange" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statutCrm", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "prospect", statutCrm: "actif", pays: "Côte d'Ivoire", accepteMailing: true }}
      columns={[
        {
          key: "nom", label: "Organisation",
          render: (r) => (
            <div>
              <p className="font-medium">{String(r.nom)}</p>
              <p className="text-xs text-[color:var(--color-muted)]">{String(r.secteur ?? "")}</p>
            </div>
          ),
        },
        { key: "type", label: "Type", render: (r) => <Pill value={r.type} map={typeColors} /> },
        { key: "contact", label: "Contact", render: (r) => <span>{String(r.contact ?? "—")}<span className="block text-xs text-[color:var(--color-muted)]">{String(r.fonction ?? "")}</span></span> },
        {
          key: "telephone", label: "Coordonnées",
          render: (r: Row) => (
            <div className="space-y-0.5 text-xs">
              {r.telephone ? <a href={`tel:${String(r.telephone).replace(/\s/g, "")}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-[color:var(--color-primary)]"><Phone size={11} />{String(r.telephone)}</a> : null}
              {r.email ? <a href={`mailto:${r.email}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-[color:var(--color-primary)]"><Mail size={11} />{String(r.email)}</a> : null}
            </div>
          ),
          exportValue: (r) => [r.telephone, r.email].filter(Boolean).join(" / "),
        },
        { key: "ville", label: "Ville", className: "hidden md:table-cell" },
        { key: "filiale", label: "Filiale", className: "hidden lg:table-cell" },
        { key: "caAnnuel", label: "CA annuel", className: "hidden xl:table-cell", render: (r) => fmtMoney(r.caAnnuel) },
        { key: "dateCreation", label: "Enregistré le", className: "hidden xl:table-cell", render: (r) => fmtDate(r.dateCreation) },
      ]}
      fields={[
        { name: "nom", label: "Organisation / nom", required: true },
        { name: "type", label: "Type", type: "select", options: opts(TYPES), required: true },
        { name: "contact", label: "Personne à contacter" },
        { name: "fonction", label: "Fonction" },
        { name: "telephone", label: "Téléphone", type: "tel" },
        { name: "email", label: "E-mail", type: "email" },
        { name: "secteur", label: "Secteur d'activité" },
        { name: "statutCrm", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "adresse", label: "Adresse", wide: true },
        { name: "ville", label: "Ville" },
        { name: "pays", label: "Pays" },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "commercial", label: "Commercial référent" },
        { name: "source", label: "Source (salon, site, recommandation…)" },
        { name: "caAnnuel", label: "CA annuel (FCFA)", type: "number" },
        { name: "tags", label: "Étiquettes", type: "tags", wide: true },
        { name: "notes", label: "Notes", type: "textarea" },
        { name: "accepteMailing", label: "Accepte de recevoir nos e-mails", type: "checkbox" },
      ]}
    />
  );
}
