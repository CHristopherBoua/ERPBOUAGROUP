"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, AlertOctagon, AlertTriangle, Info, CheckCircle2, RefreshCw, ArrowRight } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { btnSecondary } from "@/components/ui/Modal";
import { fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Alerte = {
  id: number; niveau: "critique" | "attention" | "info"; module: string; titre: string; message: string | null;
  lien: string | null; statut: string; derniereDetection: string | null; createdAt: string;
};
type Res = { data: Alerte[]; stats: { critique: number; attention: number; info: number; acquittees: number } };

const NIVEAUX = {
  critique: { label: "Critique", icon: AlertOctagon, cls: "border-l-red-600 bg-red-50/40", badge: "bg-red-600 text-white" },
  attention: { label: "Attention", icon: AlertTriangle, cls: "border-l-amber-500 bg-amber-50/40", badge: "bg-amber-100 text-amber-800" },
  info: { label: "Info", icon: Info, cls: "border-l-blue-500", badge: "bg-blue-100 text-blue-700" },
};
const MODULES: Record<string, string> = {
  finance: "Finance", rh: "RH", commercial: "Commercial", juridique: "Juridique", support_it: "Support IT",
  sysadmin: "Système", stockage: "Stockage", secretariat: "Secrétariat",
};

export default function AlertesPage() {
  const { can } = useAuth();
  const [statut, setStatut] = useState("ouverte,acquittee");
  const [module, setModule] = useState("");
  const { data, reload, loading } = useApi<Res>("alertes", { statut });
  const [scanning, setScanning] = useState(false);

  const alertes = (data?.data ?? []).filter((a) => !module || a.module === module);

  const acquitter = async (id: number) => {
    await api(`alertes/${id}/acquitter`, { method: "POST" });
    reload();
  };

  const scanner = async () => {
    setScanning(true);
    try {
      await api("alertes/scanner", { method: "POST" });
      await reload();
    } finally {
      setScanning(false);
    }
  };

  const s = data?.stats;

  return (
    <ERPLayout title="Centre d'alertes">
      <div className="max-w-[1200px] space-y-5">
        <PageHeader
          title="Centre d'alertes"
          subtitle="Anticipez les problèmes avant qu'ils n'arrivent — analyse automatique toutes les 15 minutes"
          icon={Bell}
          actions={
            <>
              <ExportMenu rows={alertes} name="alertes" title="Centre d'alertes" />
              {(can("admin") || can("sysadmin")) && (
                <button onClick={scanner} className={btnSecondary} disabled={scanning}>
                  <RefreshCw size={15} className={scanning ? "animate-spin" : ""} /> Analyser maintenant
                </button>
              )}
            </>
          }
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { k: "Critiques", v: s?.critique, c: "bg-red-600 text-white" },
            { k: "Attention", v: s?.attention, c: "bg-amber-100 text-amber-800" },
            { k: "Informations", v: s?.info, c: "bg-blue-50 text-blue-700" },
            { k: "Acquittées", v: s?.acquittees, c: "bg-white text-[color:var(--color-muted)] border border-[color:var(--color-border)]" },
          ].map((x) => (
            <div key={x.k} className={cn("rounded-xl p-4", x.c)}>
              <p className="text-2xl font-bold">{x.v ?? "—"}</p>
              <p className="text-xs opacity-80">{x.k}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <FilterSelect value={statut} onChange={setStatut} options={[
            { value: "ouverte,acquittee", label: "Actives" },
            { value: "ouverte", label: "Non traitées" },
            { value: "acquittee", label: "Acquittées" },
            { value: "resolue", label: "Résolues" },
          ]} />
          <FilterSelect value={module} onChange={setModule} options={[{ value: "", label: "Tous les modules" }, ...Object.entries(MODULES).map(([value, label]) => ({ value, label }))]} />
        </div>

        <div className="space-y-2">
          {!loading && alertes.length === 0 && (
            <div className="bg-white rounded-xl border border-[color:var(--color-border)] py-14 flex flex-col items-center gap-2 text-[color:var(--color-muted)]">
              <CheckCircle2 size={28} className="text-emerald-500" />
              Aucune alerte — tout est sous contrôle.
            </div>
          )}
          {alertes.map((a) => {
            const n = NIVEAUX[a.niveau] ?? NIVEAUX.info;
            return (
              <div key={a.id} className={cn("bg-white rounded-xl border border-[color:var(--color-border)] border-l-4 p-4 flex flex-col sm:flex-row sm:items-center gap-3", n.cls, a.statut !== "ouverte" && "opacity-70")}>
                <n.icon size={20} className="shrink-0 text-[color:var(--color-muted)]" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", n.badge)}>{n.label}</span>
                    <span className="text-xs text-[color:var(--color-muted)]">{MODULES[a.module] ?? a.module}</span>
                    {a.statut === "acquittee" && <span className="text-xs text-[color:var(--color-muted)]">· acquittée</span>}
                    {a.statut === "resolue" && <span className="text-xs text-emerald-600">· résolue</span>}
                  </div>
                  <p className="font-medium text-sm mt-1">{a.titre}</p>
                  {a.message && <p className="text-xs text-[color:var(--color-muted)]">{a.message}</p>}
                  <p className="text-[10px] text-[color:var(--color-muted)] mt-1">Détectée le {fmtDateTime(a.createdAt)} · dernière détection {fmtDateTime(a.derniereDetection)}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {a.statut === "ouverte" && (
                    <button onClick={() => acquitter(a.id)} className={btnSecondary}>Acquitter</button>
                  )}
                  {a.lien && (
                    <Link href={a.lien} className="flex items-center gap-1 px-3 py-2 rounded-lg bg-[color:var(--color-primary)] text-white text-sm">
                      Traiter <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ERPLayout>
  );
}
