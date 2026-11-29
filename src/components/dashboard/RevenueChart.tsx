"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { factures } from "@/lib/data/finance";
import { filiales as filialesStore } from "@/lib/data/store";

const MOIS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];

function formatMillions(v: number) {
  return `${v}M FCFA`;
}

/** CA facturé (TTC, hors brouillons) des 9 derniers mois, par filiale — en millions. */
function buildData() {
  const now = new Date();
  const filiales = filialesStore.map((f) => ({ key: `f${f.id}`, label: f.nom, color: f.couleur }));
  const data = Array.from({ length: 9 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 8 + i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const row: Record<string, number | string> = { mois: MOIS[d.getMonth()] };
    for (const f of filialesStore) {
      const total = factures
        .filter((x) => x.filiale === f.nom && x.date.startsWith(ym) && !["brouillon", "annulee"].includes(x.statut))
        .reduce((s, x) => s + x.montantTTC, 0);
      row[`f${f.id}`] = Math.round(total / 1e5) / 10;
    }
    return row;
  });
  return { data, filiales };
}

export function RevenueChart() {
  const { data, filiales } = buildData();
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">
            Chiffre d&apos;affaires par filiale
          </h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">
            9 derniers mois — en millions FCFA
          </p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            {filiales.map((f) => (
              <linearGradient key={f.key} id={`grad-${f.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={f.color} stopOpacity={0.15} />
                <stop offset="95%" stopColor={f.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
          <XAxis
            dataKey="mois"
            tick={{ fontSize: 11, fill: "#6B7B6B" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#6B7B6B" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}M`}
          />
          <Tooltip
            contentStyle={{
              background: "white",
              border: "1px solid #E2E8E2",
              borderRadius: "8px",
              fontSize: 12,
            }}
            formatter={(value, name) => {
              const key = String(name ?? "");
              const f = filiales.find((f) => f.key === key);
              return [formatMillions(Number(value ?? 0)), f?.label ?? key];
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
            formatter={(value) => {
              const f = filiales.find((f) => f.key === value);
              return f?.label ?? value;
            }}
          />
          {filiales.map((f) => (
            <Area
              key={f.key}
              type="monotone"
              dataKey={f.key}
              stroke={f.color}
              strokeWidth={2}
              fill={`url(#grad-${f.key})`}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
