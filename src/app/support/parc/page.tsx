"use client";

import { Monitor } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts } from "@/components/ui/ResourcePage";

const TYPES = {
  ordinateur: "Ordinateur fixe", portable: "Portable", serveur: "Serveur", imprimante: "Imprimante", telephone: "Téléphone",
  ecran: "Écran", reseau: "Équipement réseau", peripherique: "Périphérique", autre: "Autre",
};
const STATUTS = { en_service: "En service", en_panne: "En panne", en_maintenance: "En maintenance", stock: "En stock", reforme: "Réformé" };
const statutMap: Record<string, [string, string]> = {
  en_service: ["En service", "bg-emerald-100 text-emerald-700"],
  en_panne: ["En panne", "bg-red-100 text-red-700"],
  en_maintenance: ["En maintenance", "bg-amber-100 text-amber-700"],
  stock: ["En stock", "bg-blue-100 text-blue-700"],
  reforme: ["Réformé", "bg-gray-100 text-gray-500"],
};

export default function ParcPage() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const in30 = new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10);
  return (
    <ResourcePage
      resource="equipements"
      module="support_it"
      pageTitle="Support informatique — Parc"
      title="Parc informatique"
      icon={Monitor}
      newLabel="Ajouter un équipement"
      searchPlaceholder="Nom, n° de série, utilisateur, IP…"
      kpis={(rows) => [
        { label: "Équipements", value: rows.length, tone: "orange" },
        { label: "En panne", value: rows.filter((r) => r.statut === "en_panne").length, tone: "red" },
        { label: "Garantie < 30 j", value: rows.filter((r) => r.garantieFin && String(r.garantieFin) >= today && String(r.garantieFin) <= in30).length, tone: "gold" },
        { label: "Valeur du parc", value: fmtMoney(rows.reduce((s, r) => s + (Number(r.valeur) || 0), 0)), tone: "blue" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "ordinateur", statut: "en_service" }}
      columns={[
        { key: "nom", label: "Équipement", render: (r) => <span><span className="font-medium">{String(r.nom)}</span><span className="block text-xs text-[color:var(--color-muted)]">{[r.marque, r.modele].filter(Boolean).join(" ")}</span></span> },
        { key: "type", label: "Type", render: (r) => TYPES[r.type as keyof typeof TYPES] ?? String(r.type) },
        { key: "utilisateur", label: "Utilisateur", className: "hidden md:table-cell" },
        { key: "localisation", label: "Localisation", className: "hidden lg:table-cell" },
        { key: "ip", label: "IP", className: "hidden lg:table-cell", render: (r) => <span className="font-mono text-xs">{String(r.ip ?? "—")}</span> },
        { key: "garantieFin", label: "Garantie", className: "hidden md:table-cell", render: (r) => fmtDate(r.garantieFin) },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      fields={[
        { name: "nom", label: "Nom / étiquette", required: true },
        { name: "type", label: "Type", type: "select", options: opts(TYPES) },
        { name: "marque", label: "Marque" },
        { name: "modele", label: "Modèle" },
        { name: "numeroSerie", label: "N° de série" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "utilisateur", label: "Utilisateur affecté" },
        { name: "localisation", label: "Localisation" },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "systeme", label: "Système d'exploitation" },
        { name: "ip", label: "Adresse IP" },
        { name: "mac", label: "Adresse MAC" },
        { name: "dateAchat", label: "Date d'achat", type: "date" },
        { name: "garantieFin", label: "Fin de garantie", type: "date" },
        { name: "valeur", label: "Valeur d'achat (FCFA)", type: "number" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
    />
  );
}
