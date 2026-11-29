"use client";

import { useState } from "react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { KpiCard } from "@/components/ui/KpiCard";
import { AlertList, type Alert } from "@/components/ui/AlertBanner";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { TresorerieChart } from "@/components/dashboard/TresorerieChart";
import { RHStats } from "@/components/dashboard/RHStats";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { FilialeSummary } from "@/components/dashboard/FilialeSummary";
import { RecouvrementCard } from "@/components/dashboard/RecouvrementCard";
import { FacturesImpayees } from "@/components/dashboard/FacturesImpayees";
import { TopClients } from "@/components/dashboard/TopClients";
import { EvolutionEntreprise } from "@/components/dashboard/EvolutionEntreprise";
import { RevenusMensuels } from "@/components/dashboard/RevenusMensuels";
import { ObjectifsMensuels } from "@/components/dashboard/ObjectifsMensuels";
import { TableauDonnees } from "@/components/dashboard/TableauDonnees";
import { ClienteleJour } from "@/components/dashboard/ClienteleJour";
import { CaParEntite } from "@/components/dashboard/CaParEntite";
import { DepensesParEntite } from "@/components/dashboard/DepensesParEntite";
import Link from "next/link";
import { factures, transactions, formatMontant } from "@/lib/data/finance";
import {
  entreesDuJour,
  visiteursTotaux,
  clientsTotaux,
  filialesJour,
  evolutionMensuelle,
} from "@/lib/data/dashboard";
import { employes } from "@/lib/data/employes";
import { pointages } from "@/lib/data/pointages";
import { kpis } from "@/lib/data/store";
import { useApi } from "@/lib/useApi";
import {
  DollarSign,
  Wallet,
  Users,
  Package,
  AlertTriangle,
  Ticket,
  TrendingUp,
  ArrowDownCircle,
  UserCheck,
  Receipt,
} from "lucide-react";

type ApiAlerte = { id: number; niveau: string; titre: string; message: string | null; derniereDetection: string | null };

const niveauToLevel: Record<string, Alert["level"]> = { critique: "danger", attention: "warning", info: "info" };

function depuis(iso: string | null) {
  if (!iso) return "";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return min < 60 ? `Il y a ${min} min` : min < 1440 ? `Il y a ${Math.round(min / 60)} h` : new Date(iso).toLocaleDateString("fr-FR");
}

const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : undefined);

export default function DashboardPage() {
  // Alertes réelles du centre d'alertes (4 plus importantes).
  const { data: alertData } = useApi<{ data: ApiAlerte[] }>("alertes", { statut: "ouverte" });
  const [dismissed, setDismissed] = useState<string[]>([]);
  const alerts: Alert[] = (alertData?.data ?? []).slice(0, 4).map((a) => ({
    id: String(a.id),
    level: niveauToLevel[a.niveau] ?? "info",
    title: a.titre,
    description: a.message ?? "",
    time: depuis(a.derniereDetection),
  })).filter((a) => !dismissed.includes(a.id));

  function dismissAlert(id: string) {
    setDismissed((prev) => [...prev, id]);
  }

  // Indicateurs calculés à partir des données MySQL chargées au démarrage.
  const moisCourant = new Date().toISOString().slice(0, 7);
  const libelleMois = new Date().toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const caMois = filialesJour.reduce((s, f) => s + f.caMois, 0);
  const [precedent, dernier] = evolutionMensuelle.slice(-2);
  const tendanceCa = dernier && precedent ? pct(dernier.ca, precedent.ca) : undefined;
  const facImpayeesMois = factures
    .filter((f) => f.soldeRestant > 0 && f.statut !== "brouillon" && f.statut !== "annulee" && f.date.startsWith(moisCourant))
    .reduce((s, f) => s + f.soldeRestant, 0);
  const tresorerie = transactions
    .filter((t) => ["Banque", "Caisse"].includes(t.journal) && t.statut !== "annule")
    .reduce((s, t) => s + t.credit - t.debit, 0);
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const presents = pointages.filter((p) => p.date === aujourdHui && p.entree).length;
  const actifs = employes.filter((e) => e.statut !== "suspendu").length;
  const tauxPresence = actifs ? Math.round((presents / actifs) * 100) : 0;

  return (
    <ERPLayout title="Tableau de bord — Vue DG">
      <div className="space-y-6 max-w-[1600px]">

        {/* Alertes */}
        {alerts.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={15} className="text-amber-500" />
              <h2 className="text-sm font-semibold text-[color:var(--color-foreground)]">
                Alertes ({alerts.length})
              </h2>
            </div>
            <AlertList alerts={alerts} onDismiss={dismissAlert} />
          </div>
        )}

        {/* KPIs principaux */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard
            title="CA Global (mois)"
            value={dernier ? formatMontant(dernier.ca) : "—"}
            subtitle={dernier?.mois}
            trend={tendanceCa}
            trendLabel="vs mois précédent"
            icon={TrendingUp}
            color="green"
            highlight
          />
          <KpiCard
            title="Trésorerie nette"
            value={formatMontant(tresorerie)}
            subtitle="Banque + caisse (écritures)"
            icon={Wallet}
            color="gold"
          />
          <KpiCard
            title="Effectif total"
            value={String(kpis.employes ?? employes.length)}
            subtitle={`${kpis.employesActifs ?? 0} actifs`}
            icon={Users}
            color="blue"
          />
          <KpiCard
            title="Taux de présence"
            value={`${tauxPresence}%`}
            subtitle={`${presents} pointé(s) aujourd'hui`}
            icon={Users}
            color="green"
          />
          <KpiCard
            title="Stock critique"
            value={String(kpis.stockBas ?? 0)}
            subtitle="Références sous le seuil"
            icon={Package}
            color="red"
          />
          <KpiCard
            title="Tickets IT ouverts"
            value={String(kpis.ticketsOuverts ?? 0)}
            subtitle={`${kpis.alertesCritiques ?? 0} alerte(s) critique(s)`}
            icon={Ticket}
            color="orange"
          />
        </div>

        {/* KPIs financiers du jour / mois */}
        <div>
          <h2 className="text-sm font-semibold text-[color:var(--color-foreground)] mb-2">
            Indicateurs financiers
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              title="Entrées du jour"
              value={formatMontant(entreesDuJour)}
              subtitle="Toutes entités"
              icon={ArrowDownCircle}
              color="green"
            />
            <KpiCard
              title="Chiffre d'affaires du mois"
              value={formatMontant(caMois)}
              subtitle={`Factures émises — ${libelleMois}`}
              icon={TrendingUp}
              color="gold"
              highlight
            />
            <KpiCard
              title="Factures impayées du mois"
              value={formatMontant(facImpayeesMois)}
              subtitle={libelleMois}
              icon={Receipt}
              color="red"
            />
            <KpiCard
              title="Visiteurs & clients aujourd'hui"
              value={`${visiteursTotaux} / ${clientsTotaux}`}
              subtitle={`${visiteursTotaux} visiteurs · ${clientsTotaux} clients`}
              icon={UserCheck}
              color="blue"
            />
          </div>
        </div>

        {/* Recouvrement */}
        <RecouvrementCard />

        {/* Factures impayées + Top clients */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <FacturesImpayees />
          <TopClients />
        </div>

        {/* Graphiques principaux */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2">
            <RevenueChart />
          </div>
          <div>
            <RHStats />
          </div>
        </div>

        {/* Trésorerie + Activité + Filiales */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          <TresorerieChart />
          <RecentActivity />
          <FilialeSummary />
        </div>

        {/* Évolution de l'entreprise */}
        <div>
          <h2 className="text-sm font-semibold text-[color:var(--color-foreground)] mb-2">
            Évolution de l&apos;entreprise
          </h2>
          <EvolutionEntreprise />
        </div>

        {/* Statistiques — Revenus + Objectifs */}
        <div>
          <h2 className="text-sm font-semibold text-[color:var(--color-foreground)] mb-2">
            Statistiques
          </h2>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <RevenusMensuels />
            <ObjectifsMensuels />
          </div>
        </div>

        {/* Tableau de données */}
        <TableauDonnees />

        {/* Clientèle du jour par entité */}
        <div>
          <h2 className="text-sm font-semibold text-[color:var(--color-foreground)] mb-2">
            Opérationnel du jour
          </h2>
          <ClienteleJour />
        </div>

        {/* CA par entité */}
        <CaParEntite />

        {/* Dépenses du mois par entité */}
        <DepensesParEntite />

        {/* Tâches rapides */}
        <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-[color:var(--color-foreground)]">
              Actions rapides
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Factures clients", icon: DollarSign, href: "/finance/facturation/clients" },
              { label: "Valider congés", icon: Users, href: "/rh/conges", badge: kpis.congesEnAttente ? String(kpis.congesEnAttente) : undefined },
              { label: "Devis & commandes", icon: Package, href: "/commercial/devis" },
              { label: "Data analyse", icon: TrendingUp, href: "/analytics" },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  href={action.href}
                  key={action.label}
                  className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl border border-[color:var(--color-border)] hover:border-[color:var(--color-primary)] hover:bg-[#FFF0E8] transition-all text-center relative"
                >
                  {action.badge && (
                    <span className="absolute top-2 right-2 bg-[color:var(--color-accent)] text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px]">
                      {action.badge}
                    </span>
                  )}
                  <div className="w-9 h-9 rounded-lg bg-[#FFF0E8] flex items-center justify-center">
                    <Icon size={18} className="text-[color:var(--color-primary)]" />
                  </div>
                  <span className="text-xs font-medium text-[color:var(--color-foreground)]">
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

      </div>
    </ERPLayout>
  );
}
