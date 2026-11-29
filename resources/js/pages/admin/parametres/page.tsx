"use client";

import { useEffect, useState } from "react";
import { Settings, Save, Globe, Bell, Shield, Database, Download, Loader2, CheckCircle2 } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { inputClass } from "@/components/ui/Modal";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError, downloadFile } from "@/lib/api";
import { cn } from "@/lib/cn";

type Params = {
  general: { nomEntreprise: string; devise: string; langue: string; fuseauHoraire: string; exerciceFiscal: string; formatDate: string };
  notifications: Record<string, boolean>;
  securite: { dureeSessionMinutes: number; motDePasseLongueur: number; tentativesConnexion: number };
};

const SECTIONS = [
  { key: "general", label: "Général", icon: Globe },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "securite", label: "Sécurité", icon: Shield },
  { key: "donnees", label: "Données & sauvegarde", icon: Database },
] as const;

const NOTIFS: { key: string; label: string; description: string }[] = [
  { key: "budget", label: "Alertes de dépassement de budget", description: "Quand un budget est engagé à plus de 90 %" },
  { key: "candidatures", label: "Nouvelles candidatures reçues", description: "Notification au responsable RH" },
  { key: "devis", label: "Devis en attente de validation", description: "Rappel pour les devis non signés" },
  { key: "rapportHebdo", label: "Rapport hebdomadaire automatique", description: "Synthèse de direction chaque lundi" },
  { key: "declarations", label: "Alertes déclarations sociales", description: "Rappel 7 jours avant l'échéance CNPS / ITS" },
  { key: "connexionsSuspectes", label: "Connexions suspectes", description: "Alerte en cas de nombreuses tentatives refusées" },
];

const EXPORTS = [
  ["employes", "Employés"], ["conges", "Congés"], ["pointages", "Pointages"], ["bulletins", "Bulletins de paie"], ["declarations", "Déclarations"],
  ["transactions", "Écritures comptables"], ["factures", "Factures"], ["paiements", "Reçus de paiement"], ["notes-frais", "Notes de frais"], ["budgets", "Budgets"],
  ["clients", "Contacts clients & prospects"], ["opportunites", "Opportunités"], ["devis", "Devis"], ["produits", "Produits"], ["livraisons", "Livraisons"],
  ["contrats", "Contrats"], ["litiges", "Contentieux"], ["courriers", "Courrier"], ["appels", "Appels"], ["tickets", "Tickets support"], ["equipements", "Parc informatique"],
] as const;

export default function ParametresPage() {
  const { can, user } = useAuth();
  const canWrite = can("admin") && !user?.lectureSeule;
  const { data } = useApi<{ data: Params }>("parametres");
  const [section, setSection] = useState<(typeof SECTIONS)[number]["key"]>("general");
  const [p, setP] = useState<Params | null>(null);
  const [etat, setEtat] = useState<"idle" | "saving" | "saved">("idle");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setP(data.data);
  }, [data]);

  const save = async () => {
    if (!p) return;
    setEtat("saving");
    setErr(null);
    try {
      const res = await api<{ data: Params }>("parametres", { method: "PUT", body: p });
      setP(res.data);
      setEtat("saved");
      setTimeout(() => setEtat("idle"), 2000);
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Enregistrement impossible");
      setEtat("idle");
    }
  };

  const champ = (k: keyof Params["general"], label: string, options?: [string, string][]) => (
    <label className="block text-xs font-medium text-[color:var(--color-muted)]">
      {label}
      {options ? (
        <select disabled={!canWrite} className={cn(inputClass, "mt-1.5")} value={p?.general[k] ?? ""} onChange={(e) => setP((s) => s && { ...s, general: { ...s.general, [k]: e.target.value } })}>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      ) : (
        <input disabled={!canWrite} className={cn(inputClass, "mt-1.5")} value={p?.general[k] ?? ""} onChange={(e) => setP((s) => s && { ...s, general: { ...s.general, [k]: e.target.value } })} />
      )}
    </label>
  );

  return (
    <ERPLayout title="Admin — Paramètres système">
      <div className="max-w-[1200px] space-y-5">
        <PageHeader
          title="Paramètres système"
          subtitle="Configuration générale de la plateforme ERP"
          icon={Settings}
          actions={
            canWrite && section !== "donnees" ? (
              <button onClick={save} disabled={!p || etat === "saving"} className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white transition-all", etat === "saved" ? "bg-emerald-500" : "bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-light)]")}>
                {etat === "saving" ? <Loader2 size={14} className="animate-spin" /> : etat === "saved" ? <CheckCircle2 size={14} /> : <Save size={14} />}
                {etat === "saved" ? "Enregistré" : "Enregistrer"}
              </button>
            ) : undefined
          }
        />
        {err && <p className="text-sm text-red-600">{err}</p>}

        <div className="flex flex-col md:flex-row gap-5">
          <div className="md:w-56 shrink-0 flex md:flex-col gap-1 overflow-x-auto">
            {SECTIONS.map((s) => (
              <button key={s.key} onClick={() => setSection(s.key)} className={cn("flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm whitespace-nowrap", section === s.key ? "bg-[color:var(--color-primary)] text-white" : "hover:bg-gray-100")}>
                <s.icon size={15} /> <span className="font-medium">{s.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-0 bg-white rounded-xl border border-[color:var(--color-border)] p-5">
            {!p ? (
              <Loader2 className="animate-spin text-[color:var(--color-muted)]" />
            ) : section === "general" ? (
              <div className="grid md:grid-cols-2 gap-4">
                {champ("nomEntreprise", "Nom de l'entreprise")}
                {champ("devise", "Devise principale", [["XOF", "XOF — Franc CFA (BCEAO)"], ["USD", "USD — Dollar américain"], ["EUR", "EUR — Euro"]])}
                {champ("langue", "Langue d'interface", [["fr", "Français"], ["en", "English"]])}
                {champ("fuseauHoraire", "Fuseau horaire", [["Africa/Abidjan", "Africa/Abidjan (UTC+0)"], ["Africa/Dakar", "Africa/Dakar (UTC+0)"], ["Africa/Lagos", "Africa/Lagos (UTC+1)"]])}
                {champ("exerciceFiscal", "Début de l'exercice fiscal", [["janvier", "Janvier"], ["avril", "Avril"], ["juillet", "Juillet"], ["octobre", "Octobre"]])}
                {champ("formatDate", "Format de date", [["DD/MM/YYYY", "JJ/MM/AAAA"], ["MM/DD/YYYY", "MM/JJ/AAAA"], ["YYYY-MM-DD", "AAAA-MM-JJ"]])}
              </div>
            ) : section === "notifications" ? (
              <div className="divide-y divide-[color:var(--color-border)]">
                {NOTIFS.map((n) => {
                  const on = !!p.notifications[n.key];
                  return (
                    <div key={n.key} className="flex items-start justify-between gap-4 py-3">
                      <div><p className="text-sm font-medium">{n.label}</p><p className="text-xs text-[color:var(--color-muted)]">{n.description}</p></div>
                      <button
                        disabled={!canWrite}
                        onClick={() => setP((s) => s && { ...s, notifications: { ...s.notifications, [n.key]: !on } })}
                        className={cn("relative inline-flex w-11 h-6 shrink-0 rounded-full transition-colors", on ? "bg-[color:var(--color-primary)]" : "bg-gray-200")}
                        aria-pressed={on}
                        aria-label={n.label}
                      >
                        <span className={cn("inline-block w-5 h-5 mt-0.5 rounded-full bg-white shadow-sm transition-transform", on ? "translate-x-5.5" : "translate-x-0.5")} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : section === "securite" ? (
              <div className="grid md:grid-cols-3 gap-4">
                {([
                  ["dureeSessionMinutes", "Durée d'une session (minutes)"],
                  ["motDePasseLongueur", "Longueur minimale du mot de passe"],
                  ["tentativesConnexion", "Tentatives de connexion par minute"],
                ] as const).map(([k, l]) => (
                  <label key={k} className="block text-xs font-medium text-[color:var(--color-muted)]">
                    {l}
                    <input type="number" disabled={!canWrite} className={cn(inputClass, "mt-1.5")} value={p.securite[k]} onChange={(e) => setP((s) => s && { ...s, securite: { ...s.securite, [k]: Number(e.target.value) } })} />
                  </label>
                ))}
                <p className="md:col-span-3 text-xs text-[color:var(--color-muted)]">
                  Ces valeurs sont enregistrées et documentent la politique en vigueur. La durée des sessions appliquée par le serveur est
                  définie par la variable SANCTUM_TOKEN_EXPIRATION de l&apos;hébergement.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm">Exporter les données</h3>
                  <p className="text-xs text-[color:var(--color-muted)]">Téléchargement complet de chaque table, au format Excel ou CSV (sauvegarde, reprise dans un autre logiciel).</p>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {EXPORTS.map(([res, label]) => (
                    <div key={res} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[color:var(--color-border)]">
                      <span className="text-sm truncate">{label}</span>
                      <span className="flex gap-1 shrink-0">
                        <button onClick={() => downloadFile(`${res}/export`, { format: "xlsx" }, `${res}.xls`).catch((e) => setErr(e instanceof ApiError ? e.message : "Export impossible"))} className="flex items-center gap-1 text-xs text-emerald-700 hover:underline"><Download size={12} />Excel</button>
                        <button onClick={() => downloadFile(`${res}/export`, { format: "csv" }, `${res}.csv`).catch((e) => setErr(e instanceof ApiError ? e.message : "Export impossible"))} className="text-xs text-blue-700 hover:underline">CSV</button>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[color:var(--color-muted)]">
                  Seuls les modules auxquels votre compte a accès peuvent être exportés. La sauvegarde complète de la base MySQL se fait depuis
                  l&apos;hébergement (cPanel → Backup / phpMyAdmin, ou sauvegardes automatiques de Laravel Cloud).
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ERPLayout>
  );
}
