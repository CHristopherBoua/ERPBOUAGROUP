"use client";

import { useState } from "react";
import { Network, RefreshCw, KeyRound, Router, Server, Shield, Wifi, HardDrive, Globe, Cpu } from "lucide-react";
import { ResourcePage, Pill, fmtDateTime, opts, type Row } from "@/components/ui/ResourcePage";
import { api, API_URL, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TYPES = { routeur: "Routeur", switch: "Switch", firewall: "Pare-feu", serveur: "Serveur", point_acces: "Point d'accès Wi-Fi", nas: "NAS / stockage", vpn: "Passerelle VPN", autre: "Autre" };
const ICONS: Record<string, typeof Router> = { routeur: Router, switch: Network, firewall: Shield, serveur: Server, point_acces: Wifi, nas: HardDrive, vpn: Shield, autre: Globe };
const statutMap: Record<string, [string, string]> = {
  en_ligne: ["En ligne", "bg-emerald-100 text-emerald-700"],
  degrade: ["Dégradé", "bg-amber-100 text-amber-700"],
  hors_ligne: ["Hors ligne", "bg-red-100 text-red-700"],
  inconnu: ["Non vérifié", "bg-gray-100 text-gray-500"],
};

function Gauge({ v, label }: { v: unknown; label: string }) {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return (
    <span className="inline-flex items-center gap-1 text-xs" title={label}>
      <span className="w-10 h-1.5 bg-gray-100 rounded-full overflow-hidden inline-block">
        <span className={`block h-full ${n >= 90 ? "bg-red-500" : n >= 75 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(n, 100)}%` }} />
      </span>
      {label} {n.toFixed(0)}%
    </span>
  );
}

function AgentToken({ r }: { r: Row }) {
  const { can } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!can("sysadmin")) return null;
  const gen = async () => {
    if (!confirm("Générer un nouveau jeton ? L'ancien agent cessera de remonter des métriques.")) return;
    try {
      const res = await api<{ token: string }>(`noeuds-reseau/${r.id}/jeton`, { method: "POST" });
      setToken(res.token);
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Erreur");
    }
  };
  return (
    <div className="border-t border-[color:var(--color-border)] pt-4 space-y-2 text-sm">
      <p className="font-semibold flex items-center gap-2"><Cpu size={15} /> Agent de métriques (CPU, RAM, disque, trafic)</p>
      <p className="text-xs text-[color:var(--color-muted)]">
        Installez une tâche planifiée sur l&apos;équipement (ou un serveur du site) qui envoie ses mesures toutes les 5 minutes.
        Le jeton n&apos;est affiché qu&apos;une seule fois.
      </p>
      <button type="button" onClick={gen} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[color:var(--color-border)] text-xs"><KeyRound size={13} /> Générer un jeton d&apos;agent</button>
      {token && (
        <pre className="bg-gray-900 text-gray-100 text-[11px] rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all">{`curl -X POST ${API_URL}/api/monitoring/metrics \\
  -H "X-Agent-Token: ${token}" -H "Content-Type: application/json" \\
  -d '{"cpu":23.5,"ram":61,"disque":72,"traficEntrant":125000,"traficSortant":48000,"uptimeSecondes":86400}'`}</pre>
      )}
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

export default function ReseauPage() {
  const verifier = async (r: Row, reload: () => void) => {
    await api(`noeuds-reseau/${r.id}/verifier`, { method: "POST" }).catch(() => {});
    reload();
  };

  return (
    <ResourcePage
      resource="noeuds-reseau"
      module="support_it"
      pageTitle="Support informatique — Réseau"
      title="Administration réseau"
      subtitle={() => "Vérification automatique toutes les 5 minutes (port TCP) · métriques remontées par agent"}
      icon={Network}
      newLabel="Ajouter un équipement réseau"
      kpis={(rows) => [
        { label: "Équipements surveillés", value: rows.filter((r) => r.surveille).length, tone: "blue" },
        { label: "En ligne", value: rows.filter((r) => r.statut === "en_ligne").length, tone: "green" },
        { label: "Dégradés", value: rows.filter((r) => r.statut === "degrade").length, tone: "gold" },
        { label: "Hors ligne", value: rows.filter((r) => r.statut === "hors_ligne").length, tone: "red" },
      ]}
      filters={[
        { name: "type", label: "Tous les types", options: opts(TYPES) },
        { name: "statut", label: "Tous les états", options: opts({ en_ligne: "En ligne", degrade: "Dégradé", hors_ligne: "Hors ligne", inconnu: "Non vérifié" }) },
      ]}
      defaults={{ type: "routeur", surveille: true }}
      columns={[
        { key: "nom", label: "Équipement", render: (r) => { const I = ICONS[String(r.type)] ?? Globe; return <span className="flex items-center gap-2"><I size={16} className="text-[color:var(--color-primary)]" /><span><span className="font-medium">{String(r.nom)}</span><span className="block text-xs text-[color:var(--color-muted)]">{TYPES[r.type as keyof typeof TYPES]}</span></span></span>; } },
        { key: "ip", label: "Adresse", render: (r) => <span className="font-mono text-xs">{String(r.ip)}{r.port ? `:${r.port}` : ""}</span> },
        { key: "emplacement", label: "Emplacement", className: "hidden lg:table-cell" },
        { key: "latenceMs", label: "Latence", render: (r) => (r.latenceMs !== null && r.latenceMs !== undefined ? `${r.latenceMs} ms` : "—") },
        { key: "cpu", label: "Ressources", className: "hidden md:table-cell", render: (r) => <span className="flex flex-col gap-0.5"><Gauge v={r.cpu} label="CPU" /><Gauge v={r.ram} label="RAM" /><Gauge v={r.disque} label="Disque" /></span> },
        { key: "derniereVerification", label: "Vérifié", className: "hidden xl:table-cell", render: (r) => fmtDateTime(r.derniereVerification) },
        { key: "statut", label: "État", render: (r) => r.surveille ? <Pill value={r.statut} map={statutMap} /> : <span className="text-xs text-[color:var(--color-muted)]">Non surveillé</span> },
      ]}
      rowActions={(r, reload) => (
        <button onClick={() => verifier(r, reload)} className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--color-primary)] hover:underline">
          <RefreshCw size={12} /> Tester
        </button>
      )}
      editExtra={(r) => <AgentToken r={r} />}
      fields={[
        { name: "nom", label: "Nom", required: true },
        { name: "type", label: "Type", type: "select", options: opts(TYPES) },
        { name: "ip", label: "Adresse IP ou nom d'hôte", required: true },
        { name: "port", label: "Port TCP à tester (ex. 443, 22)", type: "number" },
        { name: "emplacement", label: "Emplacement" },
        { name: "filiale", label: "Filiale", type: "filiale" },
        { name: "surveille", label: "Surveillance automatique activée", type: "checkbox" },
        { name: "notes", label: "Notes (VLAN, contrat opérateur…)", type: "textarea" },
      ]}
    />
  );
}
