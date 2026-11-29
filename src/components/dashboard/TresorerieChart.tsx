"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

import { transactions } from "@/lib/data/finance";

/** Entrées (crédits) et sorties (débits) des écritures, par semaine glissante — en millions. */
function buildData() {
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  return Array.from({ length: 8 }, (_, i) => {
    const fin = new Date(now.getTime() - (7 - i) * 7 * 86400000);
    const debut = new Date(fin.getTime() - 7 * 86400000);
    const tx = transactions.filter((t) => {
      const d = new Date(t.date);
      return t.statut !== "annule" && d > debut && d <= fin;
    });
    const m = (n: number) => Math.round(n / 1e5) / 10;
    return {
      semaine: i === 7 ? "Cette sem." : `S-${7 - i}`,
      entrees: m(tx.reduce((s, t) => s + t.credit, 0)),
      sorties: -m(tx.reduce((s, t) => s + t.debit, 0)),
    };
  });
}

export function TresorerieChart() {
  const data = buildData();
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[color:var(--color-foreground)]">
            Flux de trésorerie
          </h3>
          <p className="text-xs text-[color:var(--color-muted)] mt-0.5">
            8 dernières semaines — en millions FCFA
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[color:var(--color-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-2 rounded-sm bg-[#2E7D32]" />
            Entrées
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-2 rounded-sm bg-[color:var(--color-danger)]" />
            Sorties
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barGap={2}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
          <XAxis
            dataKey="semaine"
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
            formatter={(value, name) => [
              `${Math.abs(Number(value ?? 0))}M FCFA`,
              String(name ?? "") === "entrees" ? "Entrées" : "Sorties",
            ]}
          />
          <ReferenceLine y={0} stroke="#E2E8E2" />
          <Bar dataKey="entrees" fill="#2E7D32" radius={[3, 3, 0, 0]} maxBarSize={20} />
          <Bar dataKey="sorties" fill="#EF5350" radius={[0, 0, 3, 3]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
