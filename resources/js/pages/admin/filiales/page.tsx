"use client";

import { Building2 } from "lucide-react";
import { ResourcePage, fmtMoney, type Row } from "@/components/ui/ResourcePage";
import { factures } from "@/lib/data/finance";
import { cn } from "@/lib/cn";

/** Filiales du groupe : fiche, effectif réel (employés rattachés) et CA facturé de l'année. */
export default function FilialesPage() {
  const annee = String(new Date().getFullYear());
  const caAnnee = (nom: unknown) =>
    factures.filter((f) => f.filiale === nom && f.date.startsWith(annee) && !["brouillon", "annulee"].includes(f.statut)).reduce((s, f) => s + f.montantTTC, 0);

  return (
    <ResourcePage
      resource="filiales"
      module="admin"
      pageTitle="Admin — Filiales & structure"
      title="Filiales & structure du groupe"
      icon={Building2}
      newLabel="Nouvelle filiale"
      subtitle={(rows) => `${rows.filter((r) => r.actif).length} filiale(s) active(s) · ${rows.reduce((s, r) => s + Number(r.effectif ?? 0), 0)} employé(s)`}
      kpis={(rows) => [
        { label: "Filiales actives", value: rows.filter((r) => r.actif).length, tone: "orange" },
        { label: "Effectif total", value: rows.reduce((s, r) => s + Number(r.effectif ?? 0), 0), tone: "blue" },
        { label: `CA facturé ${annee}`, value: fmtMoney(rows.reduce((s, r) => s + caAnnee(r.nom), 0)), tone: "green" },
        { label: "Objectif mensuel cumulé", value: fmtMoney(rows.reduce((s, r) => s + Number(r.objectifMensuel ?? 0), 0)), tone: "gold" },
      ]}
      defaults={{ actif: true, pays: "Côte d'Ivoire", ville: "Abidjan", couleur: "#DC5E13" }}
      columns={[
        {
          key: "nom", label: "Filiale",
          render: (r: Row) => (
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: String(r.couleur ?? "#ccc") }} />
              <span><span className="font-medium">{String(r.nom)}</span><span className="block text-xs text-[color:var(--color-muted)]">{String(r.code ?? "")} · {String(r.secteur ?? "")}</span></span>
            </span>
          ),
        },
        { key: "directeur", label: "Direction", className: "hidden md:table-cell" },
        { key: "ville", label: "Implantation", className: "hidden lg:table-cell", render: (r) => [r.ville, r.pays].filter(Boolean).join(", ") },
        { key: "effectif", label: "Effectif", render: (r) => String(r.effectif ?? 0) },
        { key: "ca", label: `CA ${annee}`, render: (r) => fmtMoney(caAnnee(r.nom)), exportValue: (r) => caAnnee(r.nom) },
        { key: "objectifMensuel", label: "Objectif / mois", className: "hidden md:table-cell", render: (r) => fmtMoney(r.objectifMensuel) },
        { key: "actif", label: "Statut", render: (r) => <span className={cn("px-2 py-0.5 rounded-full text-xs", r.actif ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500")}>{r.actif ? "Active" : "Inactive"}</span> },
      ]}
      fields={[
        { name: "nom", label: "Nom", required: true },
        { name: "code", label: "Code / sigle" },
        { name: "secteur", label: "Secteur d'activité" },
        { name: "directeur", label: "Directeur / directrice" },
        { name: "ville", label: "Ville" },
        { name: "pays", label: "Pays" },
        { name: "objectifMensuel", label: "Objectif de CA mensuel (FCFA)", type: "number" },
        { name: "couleur", label: "Couleur (graphiques)", placeholder: "#DC5E13" },
        { name: "actif", label: "Filiale active", type: "checkbox" },
      ]}
    />
  );
}
