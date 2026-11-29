"use client";

import { Receipt, Check, X, Banknote } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts, type Row } from "@/components/ui/ResourcePage";
import { employes } from "@/lib/data/employes";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const CATEGORIES = { transport: "Transport", hebergement: "Hébergement", repas: "Repas", formation: "Formation", fournitures: "Fournitures", autre: "Autre" };
const STATUTS = { en_attente: "En attente", approuve: "Approuvée", rejete: "Rejetée", rembourse: "Remboursée" };
const statutMap: Record<string, [string, string]> = {
  en_attente: ["En attente", "bg-amber-100 text-amber-700"],
  approuve: ["Approuvée", "bg-blue-100 text-blue-700"],
  rejete: ["Rejetée", "bg-red-100 text-red-700"],
  rembourse: ["Remboursée", "bg-emerald-100 text-emerald-700"],
};

async function changerStatut(r: Row, statut: string, reload: () => void) {
  const commentaire = statut === "rejete" ? prompt("Motif du rejet :") : undefined;
  if (statut === "rejete" && commentaire === null) return;
  try {
    await api(`notes-frais/${r.id}`, { method: "PUT", body: { statut, ...(commentaire ? { commentaire } : {}) } });
    reload();
  } catch (e) {
    alert(e instanceof ApiError ? e.firstMessage : "Action impossible");
  }
}

export default function NotesFraisPage() {
  const { can, user } = useAuth();
  const canWrite = can("finance") && !user?.lectureSeule;
  const somme = (rows: Row[], s: string) => rows.filter((r) => r.statut === s).reduce((t, r) => t + Number(r.montant), 0);

  return (
    <ResourcePage
      resource="notes-frais"
      module="finance"
      pageTitle="Finance — Notes de frais"
      title="Notes de frais"
      icon={Receipt}
      newLabel="Nouvelle note de frais"
      searchPlaceholder="Bénéficiaire, description…"
      kpis={(rows) => [
        { label: "À valider", value: fmtMoney(somme(rows, "en_attente")), tone: "gold" },
        { label: "Approuvées, à rembourser", value: fmtMoney(somme(rows, "approuve")), tone: "blue" },
        { label: "Remboursées", value: fmtMoney(somme(rows, "rembourse")), tone: "green" },
        { label: "Sans justificatif", value: rows.filter((r) => !r.justificatif && r.statut === "en_attente").length, tone: "red" },
      ]}
      filters={[
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
        { name: "categorie", label: "Toutes catégories", options: opts(CATEGORIES) },
      ]}
      defaults={{ statut: "en_attente", categorie: "transport", date: new Date().toISOString().slice(0, 10), justificatif: false }}
      columns={[
        { key: "date", label: "Date", render: (r) => fmtDate(r.date) },
        { key: "beneficiaire", label: "Bénéficiaire", render: (r) => <span><span className="font-medium">{String(r.beneficiaire)}</span><span className="block text-xs text-[color:var(--color-muted)]">{String(r.poste ?? "")}</span></span> },
        { key: "description", label: "Objet", render: (r) => <span><span>{String(r.description)}</span><span className="block text-xs text-[color:var(--color-muted)]">{CATEGORIES[r.categorie as keyof typeof CATEGORIES]}</span></span> },
        { key: "filiale", label: "Filiale", className: "hidden lg:table-cell" },
        { key: "justificatif", label: "Justif.", className: "hidden md:table-cell", render: (r) => (r.justificatif ? "✓" : <span className="text-red-600">Manquant</span>) },
        { key: "montant", label: "Montant", render: (r) => <span className="font-semibold whitespace-nowrap">{fmtMoney(r.montant)}</span> },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      rowActions={(r, reload) =>
        !canWrite ? null : r.statut === "en_attente" ? (
          <span className="inline-flex gap-1">
            <button onClick={() => changerStatut(r, "approuve", reload)} title="Approuver" className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 inline-flex items-center justify-center"><Check size={14} /></button>
            <button onClick={() => changerStatut(r, "rejete", reload)} title="Rejeter" className="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 inline-flex items-center justify-center"><X size={14} /></button>
          </span>
        ) : r.statut === "approuve" ? (
          <button onClick={() => changerStatut(r, "rembourse", reload)} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"><Banknote size={13} /> Rembourser</button>
        ) : null
      }
      fields={[
        { name: "employeId", label: "Employé (fiche RH)", type: "select", options: employes.map((e) => ({ value: e.id, label: `${e.prenom} ${e.nom}` })) },
        { name: "beneficiaire", label: "Bénéficiaire", required: true },
        { name: "poste", label: "Poste" },
        { name: "date", label: "Date de la dépense", type: "date", required: true },
        { name: "categorie", label: "Catégorie", type: "select", options: opts(CATEGORIES), required: true },
        { name: "montant", label: "Montant (FCFA)", type: "number", required: true },
        { name: "description", label: "Objet de la dépense", required: true, wide: true },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "justificatif", label: "Justificatif fourni", type: "checkbox" },
        { name: "commentaire", label: "Commentaire", type: "textarea" },
      ]}
    />
  );
}
