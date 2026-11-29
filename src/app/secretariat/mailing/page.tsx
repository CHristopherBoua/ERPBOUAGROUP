"use client";

import { useState } from "react";
import { Mail, Send, Users, Plus, Loader2, FlaskConical, Trash2 } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal, inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { Pill, fmtDateTime } from "@/components/ui/ResourcePage";
import { useResource } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { filiales } from "@/lib/data/store";

type Segment = { type?: string[]; secteur?: string[]; ville?: string[]; filialeId?: string[]; statutCrm?: string[]; tags?: string[] };
type Campagne = {
  id: number; nom: string; sujet: string; contenu: string; segment: Segment | null; statut: string;
  envoyeeLe: string | null; nbDestinataires: number; nbEnvoyes: number; nbEchecs: number; createdAt: string;
};

const statutMap: Record<string, [string, string]> = {
  brouillon: ["Brouillon", "bg-gray-100 text-gray-600"],
  programmee: ["Programmée", "bg-blue-100 text-blue-700"],
  envoi_en_cours: ["Envoi en cours", "bg-violet-100 text-violet-700"],
  envoyee: ["Envoyée", "bg-emerald-100 text-emerald-700"],
};

const csv = (v?: string[]) => (v ?? []).join(", ");
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function MailingPage() {
  const { can, user } = useAuth();
  const canWrite = (can("secretariat") || can("commercial")) && !user?.lectureSeule;
  const { rows, create, update, remove, reload } = useResource<Campagne>("campagnes");
  const [edit, setEdit] = useState<Partial<Campagne> | null>(null);
  const [apercu, setApercu] = useState<{ n: number; exemples: { id: number; nom: string; email: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const seg = (edit?.segment ?? {}) as Segment;
  const setSeg = (k: keyof Segment, v: string[]) => setEdit((e) => ({ ...e, segment: { ...(e?.segment ?? {}), [k]: v } }));

  const save = async () => {
    if (!edit) return null;
    setBusy(true);
    setMsg(null);
    try {
      const body = { nom: edit.nom, sujet: edit.sujet, contenu: edit.contenu, segment: edit.segment ?? {}, statut: edit.statut ?? "brouillon" };
      const saved = edit.id ? await update(edit.id, body) : await create(body);
      setEdit(saved);
      return saved;
    } catch (e) {
      setMsg(e instanceof ApiError ? e.firstMessage : "Enregistrement impossible");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const preview = async () => {
    const c = await save();
    if (!c) return;
    const r = await api<{ nbDestinataires: number; exemples: { id: number; nom: string; email: string }[] }>(`campagnes/${c.id}/apercu`);
    setApercu({ n: r.nbDestinataires, exemples: r.exemples });
  };

  const test = async () => {
    const c = await save();
    if (!c) return;
    try {
      const r = await api<{ message: string }>(`campagnes/${c.id}/test`, { method: "POST" });
      setMsg(r.message);
    } catch (e) {
      setMsg(e instanceof ApiError ? e.firstMessage : "Envoi de test impossible");
    }
  };

  const send = async () => {
    const c = await save();
    if (!c) return;
    const r = await api<{ nbDestinataires: number }>(`campagnes/${c.id}/apercu`);
    if (!confirm(`Envoyer « ${c.sujet} » à ${r.nbDestinataires} contact(s) ? Cette action est définitive.`)) return;
    try {
      const res = await api<{ message: string }>(`campagnes/${c.id}/envoyer`, { method: "POST" });
      setMsg(res.message);
      setEdit(null);
      reload();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.firstMessage : "Envoi impossible");
    }
  };

  const locked = edit?.statut === "envoyee" || edit?.statut === "envoi_en_cours";

  return (
    <ERPLayout title="Secrétariat — Mailing">
      <div className="max-w-[1400px] space-y-5">
        <PageHeader
          title="Campagnes de mailing"
          subtitle={`${rows.length} campagne(s) · ${rows.reduce((s, c) => s + c.nbEnvoyes, 0)} e-mail(s) envoyé(s)`}
          icon={Mail}
          actions={canWrite ? (
            <button onClick={() => { setEdit({ statut: "brouillon", segment: { type: ["client"] }, contenu: "Bonjour {{contact}},\n\n" }); setApercu(null); setMsg(null); }} className={btnPrimary}>
              <Plus size={15} /> Nouvelle campagne
            </button>
          ) : undefined}
        />
        {msg && !edit && <p className="text-sm bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg px-3 py-2">{msg}</p>}

        <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-[color:var(--color-border)] text-xs uppercase tracking-wider text-[color:var(--color-muted)]">
                <th className="text-left px-4 py-2.5">Campagne</th>
                <th className="text-left px-4 py-2.5 hidden md:table-cell">Cible</th>
                <th className="text-left px-4 py-2.5">Envoi</th>
                <th className="text-left px-4 py-2.5">Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} onClick={() => { setEdit(c); setApercu(null); setMsg(null); }} className="border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50 cursor-pointer">
                  <td className="px-4 py-2.5"><p className="font-medium">{c.nom}</p><p className="text-xs text-[color:var(--color-muted)] truncate max-w-md">{c.sujet}</p></td>
                  <td className="px-4 py-2.5 hidden md:table-cell text-xs text-[color:var(--color-muted)]">{Object.entries(c.segment ?? {}).filter(([, v]) => v?.length).map(([k, v]) => `${k} : ${(v as string[]).join(", ")}`).join(" · ") || "Tous les contacts"}</td>
                  <td className="px-4 py-2.5 text-xs">{c.envoyeeLe ? <>{fmtDateTime(c.envoyeeLe)}<br />{c.nbEnvoyes}/{c.nbDestinataires} envoyés{c.nbEchecs ? `, ${c.nbEchecs} échec(s)` : ""}</> : "—"}</td>
                  <td className="px-4 py-2.5"><Pill value={c.statut} map={statutMap} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="py-12 text-center text-[color:var(--color-muted)]">Aucune campagne</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? `Campagne : ${edit.nom}` : "Nouvelle campagne"}
        size="xl"
        footer={
          <>
            {edit?.id && canWrite && !locked && (
              <button onClick={async () => { if (confirm("Supprimer cette campagne ?")) { await remove(edit.id!); setEdit(null); } }} className={`${btnSecondary} mr-auto text-red-600`}><Trash2 size={14} /></button>
            )}
            <button onClick={() => setEdit(null)} className={btnSecondary}>Fermer</button>
            {canWrite && !locked && (
              <>
                <button onClick={preview} disabled={busy} className={btnSecondary}><Users size={14} /> Destinataires</button>
                <button onClick={test} disabled={busy} className={btnSecondary}><FlaskConical size={14} /> Test à moi-même</button>
                <button onClick={save} disabled={busy} className={btnSecondary}>{busy && <Loader2 size={14} className="animate-spin" />} Enregistrer</button>
                <button onClick={send} disabled={busy} className={btnPrimary}><Send size={14} /> Envoyer</button>
              </>
            )}
          </>
        }
      >
        {edit && (
          <div className="grid md:grid-cols-[1fr_260px] gap-4">
            <div className="space-y-3">
              <label className="block text-xs text-[color:var(--color-muted)]">Nom interne<input disabled={locked} className={inputClass} value={edit.nom ?? ""} onChange={(e) => setEdit({ ...edit, nom: e.target.value })} /></label>
              <label className="block text-xs text-[color:var(--color-muted)]">Objet de l&apos;e-mail<input disabled={locked} className={inputClass} value={edit.sujet ?? ""} onChange={(e) => setEdit({ ...edit, sujet: e.target.value })} /></label>
              <label className="block text-xs text-[color:var(--color-muted)]">Message (texte ou HTML)
                <textarea disabled={locked} rows={12} className={`${inputClass} font-mono text-xs`} value={edit.contenu ?? ""} onChange={(e) => setEdit({ ...edit, contenu: e.target.value })} />
              </label>
              <p className="text-xs text-[color:var(--color-muted)]">Personnalisation : <code>{"{{contact}}"}</code> <code>{"{{nom}}"}</code> <code>{"{{ville}}"}</code> <code>{"{{secteur}}"}</code></p>
              {msg && <p className="text-sm text-[color:var(--color-primary)]">{msg}</p>}
            </div>
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-muted)]">Ciblage</p>
              <div className="space-y-1">
                {(["client", "prospect", "partenaire", "fournisseur"] as const).map((t) => (
                  <label key={t} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" disabled={locked} className="accent-[color:var(--color-primary)]" checked={!!seg.type?.includes(t)}
                      onChange={(e) => setSeg("type", e.target.checked ? [...(seg.type ?? []), t] : (seg.type ?? []).filter((x) => x !== t))} />
                    {t[0].toUpperCase() + t.slice(1)}s
                  </label>
                ))}
              </div>
              <label className="block text-xs text-[color:var(--color-muted)]">Filiale
                <select disabled={locked} className={inputClass} value={seg.filialeId?.[0] ?? ""} onChange={(e) => setSeg("filialeId", e.target.value ? [e.target.value] : [])}>
                  <option value="">Toutes</option>
                  {filiales.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
                </select>
              </label>
              <label className="block text-xs text-[color:var(--color-muted)]">Secteurs<input disabled={locked} className={inputClass} placeholder="Banque & Finance, …" defaultValue={csv(seg.secteur)} onBlur={(e) => setSeg("secteur", list(e.target.value))} /></label>
              <label className="block text-xs text-[color:var(--color-muted)]">Villes<input disabled={locked} className={inputClass} placeholder="Abidjan, …" defaultValue={csv(seg.ville)} onBlur={(e) => setSeg("ville", list(e.target.value))} /></label>
              <label className="block text-xs text-[color:var(--color-muted)]">Étiquettes<input disabled={locked} className={inputClass} defaultValue={csv(seg.tags)} onBlur={(e) => setSeg("tags", list(e.target.value))} /></label>
              {apercu && (
                <div className="bg-gray-50 rounded-lg p-3 text-xs">
                  <p className="font-semibold mb-1">{apercu.n} destinataire(s)</p>
                  <ul className="space-y-0.5 text-[color:var(--color-muted)]">
                    {apercu.exemples.map((x) => <li key={x.id} className="truncate">{x.nom} — {x.email}</li>)}
                  </ul>
                </div>
              )}
              <p className="text-[11px] text-[color:var(--color-muted)]">Seuls les contacts ayant une adresse e-mail et acceptant le mailing sont ciblés.</p>
            </div>
          </div>
        )}
      </Modal>
    </ERPLayout>
  );
}
