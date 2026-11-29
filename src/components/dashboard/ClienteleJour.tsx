import { filialesJour, visiteursTotaux, clientsTotaux } from "@/lib/data/dashboard";
import { Users, UserCheck, Building2 } from "lucide-react";

export function ClienteleJour() {
  return (
    <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Building2 size={15} className="text-[color:var(--color-primary)]" />
          <h3 className="font-semibold text-[color:var(--color-foreground)]">Clientèle du jour par entité</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-xs text-[color:var(--color-muted)]">
            <Users size={12} className="text-blue-500" />
            <span className="font-semibold text-blue-600">{visiteursTotaux}</span> visiteurs
          </div>
          <div className="flex items-center gap-1 text-xs text-[color:var(--color-muted)]">
            <UserCheck size={12} className="text-emerald-500" />
            <span className="font-semibold text-emerald-600">{clientsTotaux}</span> clients
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {filialesJour.map(f => (
          <div key={f.nom} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
            <div
              className="w-2 h-8 rounded-full shrink-0"
              style={{ backgroundColor: f.color }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[color:var(--color-foreground)] truncate">{f.nom}</p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="flex items-center gap-1.5 text-xs">
                <Users size={12} className="text-blue-400" />
                <span className="font-semibold text-blue-600">{f.visiteurs}</span>
                <span className="text-[color:var(--color-muted)]">visiteurs</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <UserCheck size={12} className="text-emerald-400" />
                <span className="font-semibold text-emerald-600">{f.clients}</span>
                <span className="text-[color:var(--color-muted)]">clients</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
