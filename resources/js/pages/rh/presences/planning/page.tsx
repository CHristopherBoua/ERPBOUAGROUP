"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { Avatar } from "@/components/ui/Avatar";
import { employes } from "@/lib/data/employes";
import { demandesConge } from "@/lib/data/conges";
import { pointages } from "@/lib/data/pointages";
import { filiales } from "@/lib/data/store";
import { cn } from "@/lib/cn";

type Etat = "present" | "retard" | "conge" | "formation" | "absent" | "weekend" | "prevu" | "non_pointe";

const ETATS: Record<Etat, { label: string; cls: string; court: string }> = {
  present: { label: "Présent", cls: "bg-emerald-100 text-emerald-700", court: "P" },
  retard: { label: "Retard", cls: "bg-amber-100 text-amber-700", court: "R" },
  conge: { label: "Congé", cls: "bg-orange-100 text-orange-700", court: "C" },
  formation: { label: "Formation", cls: "bg-blue-100 text-blue-700", court: "F" },
  absent: { label: "Absent", cls: "bg-red-100 text-red-700", court: "A" },
  weekend: { label: "Week-end", cls: "bg-gray-50 text-gray-300", court: "—" },
  prevu: { label: "Prévu", cls: "bg-white text-gray-400 border border-dashed border-gray-200", court: "·" },
  non_pointe: { label: "Non pointé", cls: "bg-gray-100 text-gray-500", court: "?" },
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function lundi(d: Date) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

/** État d'un employé pour un jour : congés approuvés, pointages, statut RH. */
function etatDuJour(empId: string, statutEmp: string, jour: Date, today: string): { etat: Etat; detail?: string } {
  const d = iso(jour);
  // Un pointage réel prime, y compris un samedi ou un dimanche travaillé.
  const p = pointages.find((x) => x.employeId === empId && x.date === d);
  if (p?.entree) return { etat: p.retard > 0 ? "retard" : "present", detail: `${p.entree}${p.sortie ? ` → ${p.sortie}` : ""}${p.retard ? ` (+${p.retard} min)` : ""}` };
  if (jour.getDay() === 0 || jour.getDay() === 6) return { etat: "weekend" };
  const conge = demandesConge.find((c) => c.employeId === empId && c.statut === "approuve" && c.dateDebut <= d && c.dateFin >= d);
  if (conge) return { etat: conge.type === "Formation" ? "formation" : "conge", detail: conge.type };
  if (p?.statut === "absent") return { etat: "absent" };
  if (p?.statut === "conge") return { etat: "conge" };
  if (d > today) return { etat: "prevu" };
  if (d === today && statutEmp === "formation") return { etat: "formation" };
  return { etat: "non_pointe" };
}

export default function PlanningPage() {
  const [debut, setDebut] = useState(() => lundi(new Date()));
  const [filiale, setFiliale] = useState("");
  const [departement, setDepartement] = useState("");
  const today = iso(new Date());

  const jours = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i)), [debut]);
  const departements = [...new Set(employes.map((e) => e.departement).filter(Boolean))].sort();
  const liste = employes.filter((e) => (!filiale || e.filiale === filiale) && (!departement || e.departement === departement));

  const grille = liste.map((e) => ({ emp: e, jours: jours.map((j) => etatDuJour(e.id, e.statut, j, today)) }));
  const totaux = (Object.keys(ETATS) as Etat[]).filter((k) => !["weekend", "prevu"].includes(k)).map((k) => ({
    etat: k, n: grille.reduce((s, g) => s + g.jours.filter((j) => j.etat === k).length, 0),
  }));

  const decaler = (semaines: number) => setDebut((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + semaines * 7));
  const fin = jours[6];
  const libelle = `Semaine du ${debut.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} au ${fin.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`;

  const exportRows = grille.map((g) => ({
    employe: `${g.emp.prenom} ${g.emp.nom}`, filiale: g.emp.filiale, departement: g.emp.departement,
    ...Object.fromEntries(jours.map((j, i) => [j.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit" }), ETATS[g.jours[i].etat].label])),
  }));

  return (
    <ERPLayout title="RH — Planning des présences">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title="Planning des présences"
          subtitle={libelle}
          icon={CalendarDays}
          actions={<ExportMenu rows={exportRows} name="planning-presences" title={`Planning — ${libelle}`} />}
        />
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-[color:var(--color-border)] rounded-lg">
            <button onClick={() => decaler(-1)} className="p-2 hover:bg-gray-50 rounded-l-lg" aria-label="Semaine précédente"><ChevronLeft size={16} /></button>
            <button onClick={() => setDebut(lundi(new Date()))} className="px-3 py-1.5 text-sm hover:bg-gray-50">Cette semaine</button>
            <button onClick={() => decaler(1)} className="p-2 hover:bg-gray-50 rounded-r-lg" aria-label="Semaine suivante"><ChevronRight size={16} /></button>
          </div>
          <FilterSelect value={filiale} onChange={setFiliale} options={[{ value: "", label: "Toutes filiales" }, ...filiales.map((f) => ({ value: f.nom, label: f.nom }))]} />
          <FilterSelect value={departement} onChange={setDepartement} options={[{ value: "", label: "Tous les départements" }, ...departements.map((d) => ({ value: d, label: d }))]} />
        </div>

        <div className="flex flex-wrap gap-2">
          {totaux.map((t) => (
            <span key={t.etat} className={cn("px-3 py-1.5 rounded-lg text-xs font-medium", ETATS[t.etat].cls)}>
              {ETATS[t.etat].label} : <b>{t.n}</b> jour(s)
            </span>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-[color:var(--color-border)]">
                <th className="text-left px-4 py-2.5 text-xs uppercase tracking-wider text-[color:var(--color-muted)]">Employé</th>
                {jours.map((j) => (
                  <th key={iso(j)} className={cn("px-2 py-2.5 text-center text-xs font-semibold", iso(j) === today ? "text-[color:var(--color-primary)]" : "text-[color:var(--color-muted)]")}>
                    {j.toLocaleDateString("fr-FR", { weekday: "short" })}<span className="block text-base">{j.getDate()}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grille.map(({ emp, jours: js }) => (
                <tr key={emp.id} className="border-b border-[color:var(--color-border)] last:border-0">
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2 min-w-[180px]">
                      <Avatar prenom={emp.prenom} nom={emp.nom} size="sm" />
                      <div className="min-w-0"><p className="font-medium truncate">{emp.prenom} {emp.nom}</p><p className="text-xs text-[color:var(--color-muted)] truncate">{emp.poste}</p></div>
                    </div>
                  </td>
                  {js.map((j, i) => (
                    <td key={i} className="px-1 py-2 text-center">
                      <span title={`${ETATS[j.etat].label}${j.detail ? ` — ${j.detail}` : ""}`} className={cn("inline-flex w-10 h-8 items-center justify-center rounded-md text-xs font-bold", ETATS[j.etat].cls)}>
                        {ETATS[j.etat].court}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
              {grille.length === 0 && <tr><td colSpan={8} className="py-12 text-center text-[color:var(--color-muted)]">Aucun employé</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-[color:var(--color-muted)]">
          Calculé à partir des congés approuvés et des pointages. Survolez une case pour voir les horaires. Légende :{" "}
          {(Object.keys(ETATS) as Etat[]).map((k) => `${ETATS[k].court} ${ETATS[k].label}`).join(" · ")}.
        </p>
      </div>
    </ERPLayout>
  );
}
