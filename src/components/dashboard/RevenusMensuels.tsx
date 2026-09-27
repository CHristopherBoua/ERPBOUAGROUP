"use client";
import { evolutionMensuelle } from "@/lib/mock/dashboard";
import { formatMontant } from "@/lib/mock/finance";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

const data = evolutionMensuelle.slice(-12);

export function RevenusMensuels() {
  const max = Math.max(...data.map(d => d.ca));

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{value: number}>; label?: string }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-xs">
        <p className="font-semibold mb-1">{label}</p>
        <p className="text-[color:var(--color-primary)]">CA : {formatMontant(payload[0].value)}</p>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Revenus mensuels</h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">12 derniers mois — FCFA</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-[color:var(--color-primary)]">
            {formatMontant(data.reduce((s, d) => s + d.ca, 0))}
          </p>
          <p className="text-xs text-[color:var(--color-muted)]">Total 12 mois</p>
        </div>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#9CA3AF" }} tickLine={false} axisLine={false} />
            <YAxis
              tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)}M`}
              tick={{ fontSize: 10, fill: "#9CA3AF" }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "#FFF0E8" }} />
            <Bar dataKey="ca" radius={[4, 4, 0, 0]}>
              {data.map((d, i) => (
                <Cell
                  key={i}
                  fill={d.ca === max ? "#DC5E13" : d.ca >= d.objectif ? "#D4A017" : "#FFD0B0"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-4 mt-2 justify-center">
        {[
          { color: "#DC5E13", label: "Meilleur mois" },
          { color: "#D4A017", label: "Objectif atteint" },
          { color: "#FFD0B0", label: "Objectif non atteint" },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1 text-xs text-[color:var(--color-muted)]">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
