"use client";

import { Truck, PackageCheck } from "lucide-react";
import { ResourcePage, Pill, fmtDate, opts, type Row } from "@/components/ui/ResourcePage";
import { clients } from "@/lib/data/commercial";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const STATUTS = { en_attente: "En attente", en_cours: "En cours", livree: "Livrée", retard: "En retard", annulee: "Annulée" };
const statutMap: Record<string, [string, string]> = {
  en_attente: ["En attente", "bg-gray-100 text-gray-600"],
  en_cours: ["En cours", "bg-blue-100 text-blue-700"],
  livree: ["Livrée", "bg-emerald-100 text-emerald-700"],
  retard: ["En retard", "bg-red-100 text-red-700"],
  annulee: ["Annulée", "bg-gray-100 text-gray-400"],
};

type Article = { designation: string; quantite: number; unite?: string };

const articlesTexte = (r: Row) =>
  (Array.isArray(r.articles) ? (r.articles as Article[]) : []).map((a) => `${a.quantite} ${a.unite ?? ""} ${a.designation}`.replace(/\s+/g, " ")).join(", ");

async function livrer(r: Row, reload: () => void) {
  try {
    await api(`livraisons/${r.id}`, { method: "PUT", body: { statut: "livree" } });
    reload();
  } catch (e) {
    alert(e instanceof ApiError ? e.firstMessage : "Action impossible");
  }
}

export default function LivraisonsPage() {
  const { can, user } = useAuth();
  const canWrite = can("commercial") && !user?.lectureSeule;
  const today = new Date().toISOString().slice(0, 10);
  const ouverte = (r: Row) => ["en_attente", "en_cours", "retard"].includes(String(r.statut));

  return (
    <ResourcePage
      resource="livraisons"
      module="commercial"
      pageTitle="Commercial — Livraisons"
      title="Suivi des livraisons"
      icon={Truck}
      newLabel="Planifier une livraison"
      searchPlaceholder="N° livraison, commande, destination…"
      kpis={(rows) => [
        { label: "En cours", value: rows.filter((r) => r.statut === "en_cours").length, tone: "blue" },
        { label: "En retard", value: rows.filter((r) => ouverte(r) && String(r.datePrevue) < today).length, tone: "red" },
        { label: "À venir (7 j)", value: rows.filter((r) => ouverte(r) && String(r.datePrevue) >= today && String(r.datePrevue) <= new Date(new Date().getTime() + 7 * 86400000).toISOString().slice(0, 10)).length, tone: "gold" },
        { label: "Livrées", value: rows.filter((r) => r.statut === "livree").length, tone: "green" },
      ]}
      filters={[{ name: "statut", label: "Tous les statuts", options: opts(STATUTS) }]}
      defaults={{ statut: "en_attente", datePrevue: today, dateCommande: today }}
      columns={[
        { key: "numero", label: "N°", render: (r) => <span className="font-mono text-xs">{String(r.numero)}</span> },
        { key: "client", label: "Client", render: (r) => <span><span className="font-medium">{String(r.client ?? "—")}</span><span className="block text-xs text-[color:var(--color-muted)]">Cde {String(r.refCommande ?? "—")}</span></span> },
        { key: "articles", label: "Articles", className: "hidden lg:table-cell", render: (r) => <span className="text-xs">{articlesTexte(r) || "—"}</span>, exportValue: articlesTexte },
        { key: "destination", label: "Destination", className: "hidden md:table-cell" },
        { key: "transporteur", label: "Transporteur", className: "hidden xl:table-cell" },
        { key: "datePrevue", label: "Prévue", render: (r) => <span className={ouverte(r) && String(r.datePrevue) < today ? "text-red-600 font-semibold" : ""}>{fmtDate(r.datePrevue)}</span> },
        { key: "dateLivraison", label: "Livrée", className: "hidden md:table-cell", render: (r) => fmtDate(r.dateLivraison) },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      rowActions={(r, reload) =>
        canWrite && ouverte(r) ? (
          <button onClick={() => livrer(r, reload)} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
            <PackageCheck size={13} /> Livrée
          </button>
        ) : null
      }
      fields={[
        { name: "client", label: "Client", type: "select", options: clients.map((c) => ({ value: c.nom, label: c.nom })) },
        { name: "refCommande", label: "Réf. commande / devis" },
        { name: "dateCommande", label: "Date de commande", type: "date" },
        { name: "datePrevue", label: "Date prévue", type: "date", required: true },
        { name: "dateLivraison", label: "Date de livraison", type: "date" },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "destination", label: "Adresse de livraison", wide: true },
        { name: "transporteur", label: "Transporteur" },
        { name: "filiale", label: "Filiale expéditrice", type: "filiale" },
      ]}
    />
  );
}
