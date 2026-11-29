import { clients, formatMontantCom } from "@/lib/data/commercial";
import { Trophy } from "lucide-react";

const MEDALS = ["#D4A017", "#9CA3AF", "#CD7F32", "#6B7280", "#6B7280"];

export function TopClients() {
  const top = clients
    .filter(c => c.type === "client" && c.caAnnuel > 0)
    .sort((a, b) => b.caAnnuel - a.caAnnuel)
    .slice(0, 5);

  const maxCa = top[0]?.caAnnuel ?? 1;

  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Trophy size={15} className="text-[color:var(--color-accent)]" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Top clients</h3>
        </div>
        <span className="text-xs text-[color:var(--color-muted)]">CA annuel</span>
      </div>

      <div className="space-y-3">
        {top.map((c, i) => (
          <div key={c.id} className="flex items-center gap-3">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
              style={{ backgroundColor: MEDALS[i] }}
            >
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium text-[color:var(--color-foreground)] truncate">{c.nom}</p>
                <p className="text-sm font-semibold ml-2 shrink-0" style={{ color: MEDALS[i] }}>
                  {formatMontantCom(c.caAnnuel)}
                </p>
              </div>
              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(c.caAnnuel / maxCa) * 100}%`,
                    backgroundColor: MEDALS[i],
                  }}
                />
              </div>
              <p className="text-xs text-[color:var(--color-muted)] mt-0.5">{c.secteur} · {c.filiale}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
