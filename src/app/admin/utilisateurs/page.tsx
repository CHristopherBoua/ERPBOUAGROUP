"use client";

import { useState } from "react";
import { UserCog, Plus, Loader2, LogOut, Trash2 } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { Modal, inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { fmtDateTime } from "@/components/ui/ResourcePage";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { filiales } from "@/lib/data/store";
import { cn } from "@/lib/cn";

type U = {
  id: number; name: string; email: string; role: string; roleLabel: string; filialeId: number | null; filialeNom: string | null;
  parentId: number | null; modules: string[] | null; modulesEffectifs: string[]; lectureSeule: boolean; actif: boolean;
  expireLe: string | null; telephone: string | null; poste: string | null; lastLoginAt: string | null; lastLoginIp: string | null; tokensCount: number;
};
type Res = { data: U[]; roles: { value: string; label: string; modules: string[] }[]; modules: { value: string; label: string }[] };

export default function UtilisateursPage() {
  const { user: me } = useAuth();
  const { data, reload } = useApi<Res>("utilisateurs");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Partial<U> & { password?: string } | null>(null);
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const rows = (data?.data ?? []).filter((u) => !q || `${u.name} ${u.email} ${u.roleLabel}`.toLowerCase().includes(q.toLowerCase()));

  const open = (u: Partial<U> | null) => {
    setEdit(u);
    setCustom(!!u?.modules);
    setErr(null);
  };

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    setErr(null);
    const body = {
      name: edit.name, email: edit.email, role: edit.role, filialeId: edit.filialeId ?? null, poste: edit.poste, telephone: edit.telephone,
      actif: edit.actif ?? true, lectureSeule: edit.lectureSeule ?? false, expireLe: edit.expireLe || null,
      modules: custom ? edit.modules ?? [] : null,
      ...(edit.password ? { password: edit.password } : {}),
    };
    try {
      await api(edit.id ? `utilisateurs/${edit.id}` : "utilisateurs", { method: edit.id ? "PUT" : "POST", body });
      setEdit(null);
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Enregistrement impossible");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (u: U) => {
    if (!confirm(`Déconnecter ${u.name} de tous ses appareils ?`)) return;
    await api(`utilisateurs/${u.id}/revoquer`, { method: "POST" });
    reload();
  };

  const destroy = async (u: U) => {
    if (!confirm(`Supprimer définitivement le compte de ${u.name} ?`)) return;
    try {
      await api(`utilisateurs/${u.id}`, { method: "DELETE" });
      setEdit(null);
      reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.firstMessage : "Suppression impossible");
    }
  };

  const roleModules = data?.roles.find((r) => r.value === edit?.role)?.modules ?? [];

  return (
    <ERPLayout title="Administration — Utilisateurs">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title="Utilisateurs & rôles"
          subtitle={`${data?.data.length ?? 0} compte(s) · ${data?.data.filter((u) => u.parentId).length ?? 0} sous-utilisateur(s)`}
          icon={UserCog}
          actions={
            <>
              <ExportMenu rows={rows.map(({ modules: _m, ...r }) => r)} name="utilisateurs" title="Comptes utilisateurs" />
              <button onClick={() => open({ role: "employe", actif: true })} className={btnPrimary}><Plus size={15} /> Nouveau compte</button>
            </>
          }
        />
        <SearchBar value={q} onChange={setQ} placeholder="Nom, e-mail, rôle…" className="w-full sm:w-80" />

        <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-[color:var(--color-border)] text-xs uppercase tracking-wider text-[color:var(--color-muted)]">
                <th className="text-left px-4 py-2.5">Utilisateur</th>
                <th className="text-left px-4 py-2.5">Rôle</th>
                <th className="text-left px-4 py-2.5 hidden md:table-cell">Filiale</th>
                <th className="text-left px-4 py-2.5 hidden lg:table-cell">Dernière connexion</th>
                <th className="text-left px-4 py-2.5 hidden lg:table-cell">Sessions</th>
                <th className="text-left px-4 py-2.5">État</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} onClick={() => open(u)} className="border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50 cursor-pointer">
                  <td className="px-4 py-2.5"><p className="font-medium">{u.name}{u.parentId && <span className="ml-2 text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded">délégué</span>}</p><p className="text-xs text-[color:var(--color-muted)]">{u.email}</p></td>
                  <td className="px-4 py-2.5">{u.roleLabel}{u.lectureSeule && <span className="block text-[10px] text-[color:var(--color-muted)]">lecture seule</span>}</td>
                  <td className="px-4 py-2.5 hidden md:table-cell">{u.filialeNom ?? "—"}</td>
                  <td className="px-4 py-2.5 hidden lg:table-cell text-xs">{fmtDateTime(u.lastLoginAt)}<span className="block text-[color:var(--color-muted)] font-mono">{u.lastLoginIp}</span></td>
                  <td className="px-4 py-2.5 hidden lg:table-cell">{u.tokensCount}</td>
                  <td className="px-4 py-2.5"><span className={cn("px-2 py-0.5 rounded-full text-xs", u.actif ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500")}>{u.actif ? "Actif" : "Désactivé"}</span></td>
                  <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    {u.tokensCount > 0 && <button onClick={() => revoke(u)} className="p-1.5 rounded hover:bg-gray-100 text-[color:var(--color-muted)]" title="Déconnecter partout"><LogOut size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        size="lg"
        title={edit?.id ? `Compte de ${edit.name}` : "Nouveau compte"}
        footer={
          <>
            {edit?.id && edit.id !== me?.id && <button onClick={() => destroy(edit as U)} className={`${btnSecondary} mr-auto text-red-600`}><Trash2 size={14} /> Supprimer</button>}
            <button onClick={() => setEdit(null)} className={btnSecondary}>Annuler</button>
            <button onClick={save} disabled={busy} className={btnPrimary}>{busy && <Loader2 size={14} className="animate-spin" />} Enregistrer</button>
          </>
        }
      >
        {edit && (
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-xs text-[color:var(--color-muted)]">Nom complet *<input className={inputClass} value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="text-xs text-[color:var(--color-muted)]">E-mail *<input type="email" className={inputClass} value={edit.email ?? ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></label>
            <label className="text-xs text-[color:var(--color-muted)]">Rôle *
              <select className={inputClass} value={edit.role ?? ""} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                {data?.roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
            <label className="text-xs text-[color:var(--color-muted)]">Filiale
              <select className={inputClass} value={edit.filialeId ?? ""} onChange={(e) => setEdit({ ...edit, filialeId: e.target.value ? Number(e.target.value) : null })}>
                <option value="">—</option>
                {filiales.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </label>
            <label className="text-xs text-[color:var(--color-muted)]">Poste<input className={inputClass} value={edit.poste ?? ""} onChange={(e) => setEdit({ ...edit, poste: e.target.value })} /></label>
            <label className="text-xs text-[color:var(--color-muted)]">Téléphone<input className={inputClass} value={edit.telephone ?? ""} onChange={(e) => setEdit({ ...edit, telephone: e.target.value })} /></label>
            <label className="text-xs text-[color:var(--color-muted)]">{edit.id ? "Nouveau mot de passe (laisser vide pour conserver)" : "Mot de passe *"}
              <input type="password" autoComplete="new-password" className={inputClass} value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
              <span className="text-[10px]">10 caractères min., majuscule, minuscule et chiffre</span>
            </label>
            <label className="text-xs text-[color:var(--color-muted)]">Expiration du compte<input type="date" className={inputClass} value={edit.expireLe ?? ""} onChange={(e) => setEdit({ ...edit, expireLe: e.target.value })} /></label>
            <div className="sm:col-span-2 flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[color:var(--color-primary)]" checked={edit.actif ?? true} onChange={(e) => setEdit({ ...edit, actif: e.target.checked })} /> Compte actif</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[color:var(--color-primary)]" checked={edit.lectureSeule ?? false} onChange={(e) => setEdit({ ...edit, lectureSeule: e.target.checked })} /> Lecture seule</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="accent-[color:var(--color-primary)]" checked={custom} onChange={(e) => setCustom(e.target.checked)} /> Personnaliser les modules</label>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-muted)] mb-2">Modules accessibles</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
                {data?.modules.map((m) => {
                  const fromRole = roleModules.includes("*") || roleModules.includes(m.value);
                  const checked = custom ? !!edit.modules?.includes(m.value) : fromRole;
                  return (
                    <label key={m.value} className={cn("flex items-center gap-2 text-sm", !custom && "opacity-60")}>
                      <input type="checkbox" disabled={!custom} className="accent-[color:var(--color-primary)]" checked={checked}
                        onChange={(e) => setEdit({ ...edit, modules: e.target.checked ? [...(edit.modules ?? []), m.value] : (edit.modules ?? []).filter((x) => x !== m.value) })} />
                      {m.label}
                    </label>
                  );
                })}
              </div>
            </div>
            {err && <p className="sm:col-span-2 text-sm text-red-600">{err}</p>}
          </div>
        )}
      </Modal>
    </ERPLayout>
  );
}
