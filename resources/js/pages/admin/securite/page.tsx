"use client";

import Link from "next/link";
import { Shield, Users, UserCheck, KeyRound, LogIn, AlertTriangle, UserX, ArrowRight } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { cn } from "@/lib/cn";

type Res = {
  roles: { cle: string; label: string; modules: string[]; nbUtilisateurs: number }[];
  stats: { comptes: number; sousUtilisateurs: number; comptesInactifs: number; sessionsActives: number; connexions24h: number; echecs24h: number };
  connexions: { id: number; action: string; description: string; utilisateur: string | null; ip: string | null; userAgent: string | null; createdAt: string }[];
};

const actionCls: Record<string, string> = {
  connexion: "bg-emerald-100 text-emerald-700",
  connexion_echec: "bg-red-100 text-red-700",
  deconnexion: "bg-gray-100 text-gray-600",
};
const actionLabel: Record<string, string> = { connexion: "Connexion", connexion_echec: "Échec", deconnexion: "Déconnexion" };

/** Synthèse sécurité : rôles et droits réels, comptes, sessions et historique des connexions. */
export default function SecuritePage() {
  const { data } = useApi<Res>("securite");
  const s = data?.stats;

  const cards = [
    { l: "Comptes principaux", v: s?.comptes, I: Users, c: "text-[color:var(--color-primary)]" },
    { l: "Sous-utilisateurs", v: s?.sousUtilisateurs, I: UserCheck, c: "text-violet-600" },
    { l: "Comptes désactivés", v: s?.comptesInactifs, I: UserX, c: "text-gray-500" },
    { l: "Sessions actives (24 h)", v: s?.sessionsActives, I: KeyRound, c: "text-blue-600" },
    { l: "Connexions (24 h)", v: s?.connexions24h, I: LogIn, c: "text-emerald-600" },
    { l: "Échecs de connexion (24 h)", v: s?.echecs24h, I: AlertTriangle, c: s?.echecs24h ? "text-red-600" : "text-gray-400" },
  ];

  return (
    <ERPLayout title="Admin — Sécurité & accès">
      <div className="max-w-[1400px] space-y-5">
        <PageHeader
          title="Sécurité & accès"
          subtitle="Rôles, droits par module et activité de connexion"
          icon={Shield}
          actions={
            <Link href="/admin/utilisateurs" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[color:var(--color-primary)] text-white text-sm font-medium">
              Gérer les comptes <ArrowRight size={14} />
            </Link>
          }
        />

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {cards.map((c) => (
            <div key={c.l} className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
              <c.I size={18} className={c.c} />
              <p className="text-2xl font-bold mt-1">{c.v ?? "—"}</p>
              <p className="text-xs text-[color:var(--color-muted)]">{c.l}</p>
            </div>
          ))}
        </div>

        <div className="grid xl:grid-cols-2 gap-4">
          <section className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[color:var(--color-border)] flex items-center justify-between">
              <h3 className="font-semibold text-sm">Rôles et modules accessibles</h3>
              <ExportMenu compact rows={(data?.roles ?? []).map((r) => ({ role: r.label, modules: r.modules.join(", "), utilisateurs: r.nbUtilisateurs }))} name="roles" title="Rôles et droits" />
            </div>
            <ul className="divide-y divide-[color:var(--color-border)]">
              {data?.roles.map((r) => (
                <li key={r.cle} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm">{r.label}</p>
                    <span className="text-xs text-[color:var(--color-muted)]">{r.nbUtilisateurs} utilisateur(s)</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {r.modules.map((m) => <span key={m} className="text-[10px] bg-gray-100 rounded px-1.5 py-0.5">{m}</span>)}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[color:var(--color-border)] flex items-center justify-between">
              <h3 className="font-semibold text-sm">Dernières connexions</h3>
              <ExportMenu compact rows={data?.connexions ?? []} name="connexions" title="Historique des connexions" />
            </div>
            <table className="w-full text-xs">
              <tbody>
                {data?.connexions.map((c) => (
                  <tr key={c.id} className="border-b border-[color:var(--color-border)] last:border-0">
                    <td className="px-4 py-2 whitespace-nowrap text-[color:var(--color-muted)]">{fmtDateTime(c.createdAt)}</td>
                    <td className="px-4 py-2"><span className={cn("px-2 py-0.5 rounded-full", actionCls[c.action] ?? "bg-gray-100")}>{actionLabel[c.action] ?? c.action}</span></td>
                    <td className="px-4 py-2">{c.utilisateur ?? c.description}</td>
                    <td className="px-4 py-2 font-mono text-[color:var(--color-muted)]">{c.ip}</td>
                  </tr>
                ))}
                {data?.connexions.length === 0 && <tr><td className="px-4 py-8 text-center text-[color:var(--color-muted)]">Aucune connexion enregistrée</td></tr>}
              </tbody>
            </table>
          </section>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 space-y-1">
          <p className="font-semibold">Mesures de sécurité actives</p>
          <p>Mots de passe chiffrés (bcrypt), 10 caractères minimum avec majuscules et chiffres · blocage après 5 tentatives par minute ·
            jetons de session expirant après 7 jours et révocables · contrôle d&apos;accès par module sur chaque requête ·
            comptes délégués limités aux droits du compte parent · journal d&apos;audit de toutes les créations, modifications et suppressions.</p>
        </div>
      </div>
    </ERPLayout>
  );
}
