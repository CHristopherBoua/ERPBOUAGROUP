"use client";
import { useState } from "react";
import { evolutionMensuelle, type MoisEvolution } from "@/lib/data/dashboard";
import { formatMontant } from "@/lib/data/finance";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { TrendingUp, Award, CalendarDays, Target } from "lucide-react";

type Periode = "6m" | "12m" | "24m";

function computeStats(data: MoisEvolution[]) {
  const caCumule = data.reduce((s, d) => s + d.ca, 0);
  const caMoyenMensuel = caCumule / data.length;
  const meilleur = data.reduce((best, d) => d.ca > best.ca ? d : best, data[0]);
  const atteints = data.filter(d => d.ca >= d.objectif).length;
  const tauxObjectifs = Math.round((atteints / data.length) * 100);
  return { caCumule, caMoyenMensuel, meilleur, tauxObjectifs, atteints };
}

export function EvolutionEntreprise() {
  const [periode, setPeriode] = useState<Periode>("12m");

  const sliceMap: Record<Periode, number> = { "6m": 6, "12m": 12, "24m": 24 };
  const data = evolutionMensuelle.slice(-sliceMap[periode]);
  const { caCumule, caMoyenMensuel, meilleur, tauxObjectifs } = computeStats(data);

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{value: number; name: string; color: string}>; label?: string }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-xs">
        <p className="font-semibold mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name === "ca" ? "CA" : p.name === "objectif" ? "Objectif" : "Dépenses"} :{" "}
            {formatMontant(p.value)}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Évolution de l'entreprise</h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">Revenus et objectifs atteints</p>
        </div>
        <div className="flex gap-1">
          {(["6m", "12m", "24m"] as Periode[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriode(p)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                periode === p
                  ? "bg-[color:var(--color-primary)] text-white"
                  : "bg-gray-100 text-[color:var(--color-muted)] hover:bg-gray-200"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { icon: TrendingUp,  label: "CA cumulé",          value: formatMontant(caCumule),       color: "text-[color:var(--color-primary)]" },
          { icon: CalendarDays,label: "CA mensuel moyen",   value: formatMontant(caMoyenMensuel), color: "text-blue-600" },
          { icon: Award,       label: "Meilleur mois",      value: meilleur?.label ?? "—",        color: "text-[color:var(--color-accent)]" },
          { icon: Target,      label: "Objectifs atteints", value: `${tauxObjectifs}%`,           color: "text-emerald-600" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-3">
            <Icon size={14} className={`${color} mb-1`} />
            <p className={`text-base font-bold ${color}`}>{value}</p>
            <p className="text-xs text-[color:var(--color-muted)]">{label}</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradCa" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#DC5E13" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#DC5E13" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradDep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C62828" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#C62828" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#9CA3AF" }} tickLine={false} axisLine={false} />
            <YAxis
              tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)}M`}
              tick={{ fontSize: 10, fill: "#9CA3AF" }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={data[0]?.objectif}
              stroke="#D4A017"
              strokeDasharray="4 3"
              label={{ value: "Obj.", position: "insideTopLeft", fontSize: 10, fill: "#D4A017" }}
            />
            <Area type="monotone" dataKey="depenses" name="depenses" stroke="#C62828" strokeWidth={1.5} fill="url(#gradDep)" dot={false} />
            <Area type="monotone" dataKey="ca" name="ca" stroke="#DC5E13" strokeWidth={2} fill="url(#gradCa)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-4 mt-2 justify-center">
        {[
          { color: "#DC5E13", label: "CA mensuel" },
          { color: "#C62828", label: "Dépenses" },
          { color: "#D4A017", label: "Objectif (ligne)" },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1 text-xs text-[color:var(--color-muted)]">
            <span className="w-3 h-0.5 rounded-full inline-block" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
