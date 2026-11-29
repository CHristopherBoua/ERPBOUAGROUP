"use client";

import { Wrench } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";

const TYPES = { preventive: "Préventive", corrective: "Corrective", mise_a_jour: "Mise à jour", sauvegarde: "Sauvegarde / restauration" };
const STATUTS = { planifiee: "Planifiée", en_cours: "En cours", terminee: "Terminée", reportee: "Reportée" };
const statutMap: Record<string, [string, string]> = {
  planifiee: ["Planifiée", "bg-blue-100 text-blue-700"],
  en_cours: ["En cours", "bg-violet-100 text-violet-700"],
  terminee: ["Terminée", "bg-emerald-100 text-emerald-700"],
  reportee: ["Reportée", "bg-amber-100 text-amber-700"],
};

export default function MaintenancePage() {
  const { data } = useApi<{ data: { id: number; nom: string }[] }>("equipements", { per_page: 1000 });
  const equipements = data?.data ?? [];
  const nomEquipement = (id: unknown) => equipements.find((e) => e.id === Number(id))?.nom ?? "—";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <ResourcePage
      resource="maintenances"
      module="support_it"
      pageTitle="Support informatique — Maintenance"
      title="Plan de maintenance"
      icon={Wrench}
      newLabel="Planifier une intervention"
      kpis={(rows) => [
        { label: "Planifiées", value: rows.filter((r) => r.statut === "planifiee").length, tone: "blue" },
        { label: "En retard", value: rows.filter((r) => r.statut === "planifiee" && String(r.datePrevue) < today).length, tone: "red" },
        { label: "Terminées", value: rows.filter((r) => r.statut === "terminee").length, tone: "green" },
        { label: "Coût total", value: fmtMoney(rows.reduce((s, r) => s + (Number(r.cout) || 0), 0)), tone: "gold" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "preventive", statut: "planifiee", datePrevue: today }}
      columns={[
        { key: "datePrevue", label: "Prévue le", render: (r) => <span className={r.statut === "planifiee" && String(r.datePrevue) < today ? "text-red-600 font-semibold" : ""}>{fmtDate(r.datePrevue)}</span> },
        { key: "titre", label: "Intervention", render: (r) => <span className="font-medium">{String(r.titre)}</span> },
        { key: "type", label: "Type", render: (r) => TYPES[r.type as keyof typeof TYPES] ?? String(r.type) },
        { key: "equipementId", label: "Équipement", className: "hidden md:table-cell", render: (r) => nomEquipement(r.equipementId), exportValue: (r) => nomEquipement(r.equipementId) },
        { key: "technicien", label: "Technicien", className: "hidden md:table-cell" },
        { key: "cout", label: "Coût", className: "hidden lg:table-cell", render: (r) => fmtMoney(r.cout) },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      fields={[
        { name: "titre", label: "Intervention", required: true, wide: true },
        { name: "type", label: "Type", type: "select", options: opts(TYPES) },
        { name: "equipementId", label: "Équipement", type: "select", options: equipements.map((e) => ({ value: String(e.id), label: e.nom })) },
        { name: "datePrevue", label: "Date prévue", type: "date", required: true },
        { name: "dateRealisee", label: "Date réalisée", type: "date" },
        { name: "technicien", label: "Technicien / prestataire" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "cout", label: "Coût (FCFA)", type: "number" },
        { name: "notes", label: "Compte rendu", type: "textarea" },
      ]}
    />
  );
}
