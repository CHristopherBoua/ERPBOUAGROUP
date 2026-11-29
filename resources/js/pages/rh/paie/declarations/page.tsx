"use client";

import { FileText, Send } from "lucide-react";
import { ResourcePage, Pill, fmtDate, fmtMoney, opts, type Row } from "@/components/ui/ResourcePage";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TYPES = { CNPS: "CNPS — cotisations sociales", ITS: "ITS — impôt sur salaires", TS: "TS — taxe sur salaires", FDFP: "FDFP — formation" };
const STATUTS = { a_soumettre: "À soumettre", soumise: "Soumise", validee: "Validée", en_retard: "En retard" };
const statutMap: Record<string, [string, string]> = {
  a_soumettre: ["À soumettre", "bg-amber-100 text-amber-700"],
  soumise: ["Soumise", "bg-blue-100 text-blue-700"],
  validee: ["Validée", "bg-emerald-100 text-emerald-700"],
  en_retard: ["En retard", "bg-red-100 text-red-700"],
};

async function soumettre(r: Row, reload: () => void) {
  const reference = prompt(`Référence de télédéclaration ${r.type} ${r.periode} :`);
  if (reference === null) return;
  try {
    await api(`declarations/${r.id}`, { method: "PUT", body: { statut: "soumise", reference: reference || null } });
    reload();
  } catch (e) {
    alert(e instanceof ApiError ? e.firstMessage : "Action impossible");
  }
}

export default function DeclarationsPage() {
  const { can, user } = useAuth();
  const canWrite = (can("rh") || can("finance")) && !user?.lectureSeule;
  const today = new Date().toISOString().slice(0, 10);
  const enCours = (r: Row) => ["a_soumettre", "en_retard"].includes(String(r.statut));

  return (
    <ResourcePage
      resource="declarations"
      module="rh"
      pageTitle="Paie — Déclarations sociales et fiscales"
      title="Déclarations sociales & fiscales"
      icon={FileText}
      newLabel="Nouvelle déclaration"
      kpis={(rows) => [
        { label: "À soumettre", value: fmtMoney(rows.filter(enCours).reduce((s, r) => s + Number(r.montant), 0)), tone: "gold" },
        { label: "Échéance dépassée", value: rows.filter((r) => enCours(r) && String(r.echeance) < today).length, tone: "red" },
        { label: "Soumises / validées", value: rows.filter((r) => ["soumise", "validee"].includes(String(r.statut))).length, tone: "green" },
        { label: "Prochaine échéance", value: fmtDate(rows.filter(enCours).map((r) => String(r.echeance)).sort()[0]), tone: "blue" },
      ]}
      filters={[
        { name: "type", label: "Tous les organismes", options: opts({ CNPS: "CNPS", ITS: "ITS", TS: "TS", FDFP: "FDFP" }) },
        { name: "statut", label: "Tous les statuts", options: opts(STATUTS) },
      ]}
      defaults={{ type: "CNPS", statut: "a_soumettre", libelle: "Cotisations sociales CNPS" }}
      columns={[
        { key: "type", label: "Organisme", render: (r) => <span className="font-semibold">{String(r.type)}</span> },
        { key: "libelle", label: "Déclaration", render: (r) => <span><span>{String(r.libelle)}</span><span className="block text-xs text-[color:var(--color-muted)]">{String(r.periode)}</span></span> },
        { key: "echeance", label: "Échéance", render: (r) => <span className={enCours(r) && String(r.echeance) < today ? "text-red-600 font-semibold" : ""}>{fmtDate(r.echeance)}</span> },
        { key: "montant", label: "Montant", render: (r) => <span className="font-semibold whitespace-nowrap">{fmtMoney(r.montant)}</span> },
        { key: "reference", label: "Référence", className: "hidden md:table-cell", render: (r) => <span className="font-mono text-xs">{String(r.reference ?? "—")}</span> },
        { key: "filiale", label: "Filiale", className: "hidden lg:table-cell" },
        { key: "statut", label: "Statut", render: (r) => <Pill value={r.statut} map={statutMap} /> },
      ]}
      rowActions={(r, reload) =>
        canWrite && enCours(r) ? (
          <button onClick={() => soumettre(r, reload)} className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--color-primary)] hover:underline">
            <Send size={12} /> Marquer soumise
          </button>
        ) : null
      }
      fields={[
        { name: "type", label: "Organisme", type: "select", options: opts(TYPES), required: true },
        { name: "libelle", label: "Libellé", required: true },
        { name: "periode", label: "Période (ex. Novembre 2026)", required: true },
        { name: "echeance", label: "Échéance", type: "date", required: true },
        { name: "montant", label: "Montant (FCFA)", type: "number", required: true },
        { name: "statut", label: "Statut", type: "select", options: opts(STATUTS) },
        { name: "reference", label: "Référence de télédéclaration" },
        { name: "filiale", label: "Filiale", type: "filiale" },
      ]}
    />
  );
}
