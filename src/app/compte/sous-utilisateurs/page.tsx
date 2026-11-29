"use client";

import { useState } from "react";
import { Users, Plus, Loader2, Trash2, ShieldCheck } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal, inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { fmtDate, fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";

type Sub = { id: number; name: string; email: string; modules: string[]; lectureSeule: boolean; actif: boolean; expireLe: string | null; poste: string | null; lastLoginAt: string | null; tokensCount: number };
type Res = { data: Sub[]; modulesDisponibles: { value: string; label: string }[] };

/** Délégation : un compte principal crée des accès limités (modules, lecture seule, date d'expiration). */
export default function SousUtilisateursPage() {
  const { user } = useAuth();
  const { data, reload } = useApi<Res>("sous-utilisateurs");
  const [edit, setEdit] = useState<(Partial<Sub> & { password?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    setErr(null);
    try {
      const body = { name: edit.name, email: edit.email, modules: edit.modules ?? [], lectureSeule: !!edit.lectureSeule, actif: edit.actif ?? true, expireLe: edit.expireLe || null, poste: edit.poste, ...(edit.password ? { password: edit.password } : {}) };
      await api(edit.id ? `sous-utilisateurs/${edit.id}` : "sous-utilisateurs", { method: edit.id ? "PUT" : "POST", body });
      setEdit(null);
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!edit?.id || !confirm(`Supprimer l'accès de ${edit.name} ?`)) return;
    await api(`sous-utilisateurs/${edit.id}`, { method: "DELETE" });
    setEdit(null);
    reload();
  };

  const labels = Object.fromEntries((data?.modulesDisponibles ?? []).map((m) => [m.value, m.label]));

  if (user?.estSousUtilisateur) {
    return (
      <ERPLayout title="Sous-utilisateurs">
        <p className="text-sm text-[color:var(--color-muted)]">Un compte délégué ne peut pas créer de sous-utilisateurs.</p>
      </ERPLayout>
    );
  }

  return (
    <ERPLayout title="Mon compte — Sous-utilisateurs">
      <div className="max-w-[1100px] space-y-5">
        <PageHeader
          title="Sous-utilisateurs"
          subtitle="Déléguez une partie de vos accès sans partager votre mot de passe"
          icon={Users}
          actions={<button onClick={() => { setEdit({ modules: [], lectureSeule: true, actif: true }); setErr(null); }} className={btnPrimary}><Plus size={15} /> Ajouter un délégué</button>}
        />
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
          <ShieldCheck size={18} className="shrink-0 mt-0.5" />
          <p>Un sous-utilisateur n&apos;obtient jamais plus de droits que vous. Vous pouvez le limiter à certains modules, en lecture seule, avec une date d&apos;expiration. Toutes ses actions sont tracées dans le journal d&apos;audit, et il est déconnecté immédiatement si vous le désactivez.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data?.data.map((s) => (
            <button key={s.id} onClick={() => { setEdit(s); setErr(null); }} className="text-left bg-white rounded-xl border border-[color:var(--color-border)] p-4 hover:shadow-md hover:border-[color:var(--color-primary)] transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{s.name}</p>
                  <p className="text-xs text-[color:var(--color-muted)] truncate">{s.email}</p>
                </div>
                <span className={cn("px-2 py-0.5 rounded-full text-[10px] shrink-0", s.actif ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500")}>{s.actif ? "Actif" : "Suspendu"}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-3">
                {s.modules.map((m) => <span key={m} className="text-[10px] bg-gray-100 rounded px-1.5 py-0.5">{labels[m] ?? m}</span>)}
              </div>
              <p className="text-[11px] text-[color:var(--color-muted)] mt-3">
                {s.lectureSeule ? "Lecture seule" : "Lecture & écriture"} · {s.expireLe ? `expire le ${fmtDate(s.expireLe)}` : "sans expiration"}
                <br />Dernière connexion : {fmtDateTime(s.lastLoginAt)}
              </p>
            </button>
          ))}
          {data?.data.length === 0 && <p className="text-sm text-[color:var(--color-muted)]">Aucun sous-utilisateur.</p>}
        </div>
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Accès de ${edit.name}` : "Nouveau sous-utilisateur"}
        footer={
          <>
            {edit?.id && <button onClick={remove} className={`${btnSecondary} mr-auto text-red-600`}><Trash2 size={14} /></button>}
            <button onClick={() => setEdit(null)} className={btnSecondary}>Annuler</button>
            <button onClick={save} disabled={busy} className={btnPrimary}>{busy && <Loader2 size={14} className="animate-spin" />} Enregistrer</button>
          </>
        }
      >
        {edit && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-xs text-[color:var(--color-muted)]">Nom *<input className={inputClass} value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
              <label className="text-xs text-[color:var(--color-muted)]">E-mail *<input type="email" className={inputClass} value={edit.email ?? ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></label>
              <label className="text-xs text-[color:var(--color-muted)]">{edit.id ? "Nouveau mot de passe" : "Mot de passe *"}<input type="password" autoComplete="new-password" className={inputClass} value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></label>
              <label className="text-xs text-[color:var(--color-muted)]">Fin d&apos;accès<input type="date" className={inputClass} value={edit.expireLe ?? ""} onChange={(e) => setEdit({ ...edit, expireLe: e.target.value })} /></label>
              <label className="sm:col-span-2 text-xs text-[color:var(--color-muted)]">Fonction<input className={inputClass} value={edit.poste ?? ""} onChange={(e) => setEdit({ ...edit, poste: e.target.value })} placeholder="Assistante de direction, stagiaire…" /></label>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-muted)] mb-2">Modules délégués</p>
              <div className="grid grid-cols-2 gap-1.5">
                {data?.modulesDisponibles.map((m) => (
                  <label key={m.value} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-[color:var(--color-primary)]" checked={!!edit.modules?.includes(m.value)}
                      onChange={(e) => setEdit({ ...edit, modules: e.target.checked ? [...(edit.modules ?? []), m.value] : (edit.modules ?? []).filter((x) => x !== m.value) })} />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[color:var(--color-primary)]" checked={!!edit.lectureSeule} onChange={(e) => setEdit({ ...edit, lectureSeule: e.target.checked })} /> Lecture seule</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[color:var(--color-primary)]" checked={edit.actif ?? true} onChange={(e) => setEdit({ ...edit, actif: e.target.checked })} /> Accès actif</label>
            </div>
            {err && <p className="text-sm text-red-600">{err}</p>}
          </div>
        )}
      </Modal>
    </ERPLayout>
  );
}
