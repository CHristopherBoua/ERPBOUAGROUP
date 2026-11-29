"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  HardDrive, Folder, FolderPlus, Upload, FileText, FileImage, FileSpreadsheet, FileArchive, FileVideo, FileAudio,
  File as FileIcon, Download, Trash2, RotateCcw, ChevronRight, Home, Pencil, Eye, Loader2, Search, X,
} from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { api, ApiError, downloadFile, previewUrl } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";

type Dossier = { id: number; nom: string; nbFichiers: number; nbDossiers: number; module: string | null };
type Fichier = { id: number; nom: string; mime: string | null; extension: string | null; taille: number; proprietaire: string | null; createdAt: string; telechargements: number; dossierId: number | null };
type Browse = { dossier: Dossier | null; chemin: { id: number; nom: string }[]; dossiers: Dossier[]; fichiers: Fichier[] };
type Stats = { utilise: number; quota: number; nbFichiers: number; nbDossiers: number; corbeille: number; parType: { categorie: string; nombre: number; taille: number }[]; disk: string };

function taille(o: number) {
  if (!o) return "0 o";
  const u = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.min(Math.floor(Math.log(o) / Math.log(1024)), u.length - 1);
  return `${(o / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
}

function iconFor(f: Fichier) {
  const m = f.mime ?? "";
  if (m.startsWith("image/")) return { I: FileImage, c: "text-pink-600" };
  if (m.startsWith("video/")) return { I: FileVideo, c: "text-violet-600" };
  if (m.startsWith("audio/")) return { I: FileAudio, c: "text-teal-600" };
  if (m === "application/pdf") return { I: FileText, c: "text-red-600" };
  if (/sheet|excel|csv/.test(m)) return { I: FileSpreadsheet, c: "text-emerald-600" };
  if (/zip|rar|compressed|7z/.test(m)) return { I: FileArchive, c: "text-amber-600" };
  if (/word|document|text/.test(m)) return { I: FileText, c: "text-blue-600" };
  return { I: FileIcon, c: "text-gray-500" };
}

export default function FichiersPage() {
  const { user } = useAuth();
  const readOnly = !!user?.lectureSeule;
  const [dossierId, setDossierId] = useState<number | null>(null);
  const [corbeille, setCorbeille] = useState(false);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const { data, loading, reload } = useApi<Browse>("stockage", { dossier: dossierId, corbeille: corbeille ? 1 : undefined, q: query || undefined });
  const { data: stats, reload: reloadStats } = useApi<Stats>("stockage/stats");
  const [uploading, setUploading] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; f: Fichier } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ouvre directement un dossier passé dans l'URL (?dossier=12), ex. depuis la recherche Ctrl+K.
  useEffect(() => {
    const d = new URLSearchParams(window.location.search).get("dossier");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (d) setDossierId(Number(d));
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  const refresh = useCallback(() => {
    reload();
    reloadStats();
  }, [reload, reloadStats]);

  const fail = (e: unknown) => setError(e instanceof ApiError ? e.firstMessage : "Opération impossible");

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    setError(null);
    // Envoi par lots de 10 pour rester sous la limite de taille des requêtes.
    for (let i = 0; i < list.length; i += 10) {
      const batch = list.slice(i, i + 10);
      setUploading(`Envoi de ${Math.min(i + 10, list.length)} / ${list.length} fichier(s)…`);
      const fd = new FormData();
      batch.forEach((f) => fd.append("fichiers[]", f));
      if (dossierId) fd.append("dossierId", String(dossierId));
      try {
        await api("stockage/fichiers", { method: "POST", body: fd });
      } catch (e) {
        fail(e);
        break;
      }
    }
    setUploading(null);
    refresh();
  };

  const newFolder = async () => {
    const nom = prompt("Nom du nouveau dossier :");
    if (!nom) return;
    try {
      await api("stockage/dossiers", { method: "POST", body: { nom, parentId: dossierId } });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const renameFolder = async (d: Dossier) => {
    const nom = prompt("Nouveau nom :", d.nom);
    if (!nom || nom === d.nom) return;
    try {
      await api(`stockage/dossiers/${d.id}`, { method: "PUT", body: { nom } });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const deleteFolder = async (d: Dossier) => {
    if (!confirm(`Supprimer le dossier « ${d.nom} » ? Il doit être vide.`)) return;
    try {
      await api(`stockage/dossiers/${d.id}`, { method: "DELETE" });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const renameFile = async (f: Fichier) => {
    const nom = prompt("Nouveau nom :", f.nom);
    if (!nom || nom === f.nom) return;
    try {
      await api(`stockage/fichiers/${f.id}`, { method: "PUT", body: { nom } });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const trash = async (f: Fichier) => {
    try {
      await api(`stockage/fichiers/${f.id}`, { method: "DELETE" });
      refresh();
    } catch (e) {
      fail(e);
    }
  };

  const restore = async (f: Fichier) => {
    await api(`stockage/fichiers/${f.id}/restaurer`, { method: "POST" }).catch(fail);
    refresh();
  };

  const purge = async (f: Fichier) => {
    if (!confirm(`Supprimer définitivement « ${f.nom} » ? Cette action est irréversible.`)) return;
    await api(`stockage/fichiers/${f.id}/definitif`, { method: "DELETE" }).catch(fail);
    refresh();
  };

  const openPreview = async (f: Fichier) => {
    try {
      setPreview({ url: await previewUrl(`stockage/fichiers/${f.id}/telecharger`), f });
    } catch (e) {
      fail(e);
    }
  };

  const canPreview = (f: Fichier) => /^(image\/(png|jpe?g|gif|webp)|application\/pdf|text\/plain)/.test(f.mime ?? "");
  const pct = stats && stats.quota ? Math.min(100, (stats.utilise / stats.quota) * 100) : 0;

  return (
    <ERPLayout title="Stockage — Gestionnaire de fichiers">
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title="Gestionnaire de fichiers"
          subtitle={stats ? `${stats.nbFichiers} fichier(s) · ${stats.nbDossiers} dossier(s) · stockage ${stats.disk}` : undefined}
          icon={HardDrive}
          actions={
            !readOnly && !corbeille ? (
              <>
                <button onClick={newFolder} className={btnSecondary}><FolderPlus size={15} /><span className="hidden sm:inline">Nouveau dossier</span></button>
                <button onClick={() => inputRef.current?.click()} className={btnPrimary}><Upload size={15} /><span className="hidden sm:inline">Téléverser</span></button>
                <input ref={inputRef} type="file" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
              </>
            ) : undefined
          }
        />

        <div className="grid lg:grid-cols-[1fr_280px] gap-4">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <nav className="flex items-center gap-1 text-sm flex-wrap flex-1 min-w-0">
                <button onClick={() => { setCorbeille(false); setDossierId(null); }} className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100">
                  <Home size={14} /> Racine
                </button>
                {!corbeille && data?.chemin.map((c) => (
                  <span key={c.id} className="flex items-center gap-1">
                    <ChevronRight size={13} className="text-gray-400" />
                    <button onClick={() => setDossierId(c.id)} className="px-2 py-1 rounded hover:bg-gray-100">{c.nom}</button>
                  </span>
                ))}
                {corbeille && <span className="flex items-center gap-1"><ChevronRight size={13} className="text-gray-400" /> Corbeille</span>}
              </nav>
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--color-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un fichier…" className="pl-8 pr-7 py-1.5 rounded-lg border border-[color:var(--color-border)] text-sm w-56" />
                {q && <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2"><X size={13} /></button>}
              </div>
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
            {uploading && <p className="text-sm text-[color:var(--color-primary)] flex items-center gap-2"><Loader2 size={14} className="animate-spin" />{uploading}</p>}

            <div
              onDragOver={(e) => { if (!readOnly && !corbeille) { e.preventDefault(); setDragOver(true); } }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); if (!readOnly && !corbeille) upload(e.dataTransfer.files); }}
              className={cn("bg-white rounded-xl border-2 transition-colors min-h-[320px]", dragOver ? "border-dashed border-[color:var(--color-primary)] bg-[#FFF8F3]" : "border-[color:var(--color-border)]")}
            >
              {loading && !data ? (
                <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-[color:var(--color-muted)]" /></div>
              ) : (
                <>
                  {!!data?.dossiers.length && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 p-3 border-b border-[color:var(--color-border)]">
                      {data.dossiers.map((d) => (
                        <div key={d.id} className="group relative flex items-center gap-2 p-3 rounded-lg hover:bg-gray-50 cursor-pointer" onDoubleClick={() => setDossierId(d.id)} onClick={() => setDossierId(d.id)}>
                          <Folder size={22} className="text-amber-500 shrink-0" fill="currentColor" fillOpacity={0.2} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{d.nom}</p>
                            <p className="text-[10px] text-[color:var(--color-muted)]">{d.nbDossiers} dossier(s) · {d.nbFichiers} fichier(s)</p>
                          </div>
                          {!readOnly && (
                            <div className="absolute right-1 top-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                              <button onClick={() => renameFolder(d)} className="p-1 rounded hover:bg-white" title="Renommer"><Pencil size={12} /></button>
                              <button onClick={() => deleteFolder(d)} className="p-1 rounded hover:bg-white text-red-600" title="Supprimer"><Trash2 size={12} /></button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-[color:var(--color-muted)] border-b border-[color:var(--color-border)]">
                        <th className="text-left font-semibold px-4 py-2">Nom</th>
                        <th className="text-left font-semibold px-4 py-2 hidden md:table-cell">Propriétaire</th>
                        <th className="text-left font-semibold px-4 py-2 hidden sm:table-cell">Taille</th>
                        <th className="text-left font-semibold px-4 py-2 hidden lg:table-cell">Ajouté le</th>
                        <th className="px-4 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {data?.fichiers.map((f) => {
                        const { I, c } = iconFor(f);
                        return (
                          <tr key={f.id} className="border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50">
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <I size={18} className={cn(c, "shrink-0")} />
                                <span className="truncate">{f.nom}</span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 hidden md:table-cell text-[color:var(--color-muted)]">{f.proprietaire ?? "—"}</td>
                            <td className="px-4 py-2.5 hidden sm:table-cell text-[color:var(--color-muted)]">{taille(f.taille)}</td>
                            <td className="px-4 py-2.5 hidden lg:table-cell text-[color:var(--color-muted)]">{new Date(f.createdAt).toLocaleDateString("fr-FR")}</td>
                            <td className="px-4 py-2.5">
                              <div className="flex justify-end gap-1 text-[color:var(--color-muted)]">
                                {corbeille ? (
                                  <>
                                    <button onClick={() => restore(f)} className="p-1.5 rounded hover:bg-gray-100" title="Restaurer"><RotateCcw size={15} /></button>
                                    <button onClick={() => purge(f)} className="p-1.5 rounded hover:bg-gray-100 text-red-600" title="Supprimer définitivement"><Trash2 size={15} /></button>
                                  </>
                                ) : (
                                  <>
                                    {canPreview(f) && <button onClick={() => openPreview(f)} className="p-1.5 rounded hover:bg-gray-100" title="Aperçu"><Eye size={15} /></button>}
                                    <button onClick={() => downloadFile(`stockage/fichiers/${f.id}/telecharger`, undefined, f.nom).catch(fail)} className="p-1.5 rounded hover:bg-gray-100" title="Télécharger"><Download size={15} /></button>
                                    {!readOnly && <button onClick={() => renameFile(f)} className="p-1.5 rounded hover:bg-gray-100" title="Renommer"><Pencil size={15} /></button>}
                                    {!readOnly && <button onClick={() => trash(f)} className="p-1.5 rounded hover:bg-gray-100 text-red-600" title="Mettre à la corbeille"><Trash2 size={15} /></button>}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {data && data.fichiers.length === 0 && data.dossiers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-16 text-center text-[color:var(--color-muted)]">
                            {corbeille ? "La corbeille est vide." : readOnly ? "Dossier vide." : "Dossier vide — glissez-déposez des fichiers ici ou cliquez sur Téléverser."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </div>

          <aside className="space-y-3">
            <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
              <p className="text-sm font-semibold mb-2">Espace utilisé</p>
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <div className={cn("h-full rounded-full", pct > 85 ? "bg-red-500" : "bg-[color:var(--color-primary)]")} style={{ width: `${Math.max(pct, 1)}%` }} />
              </div>
              <p className="text-xs text-[color:var(--color-muted)] mt-2">{taille(stats?.utilise ?? 0)} sur {taille(stats?.quota ?? 0)} ({pct.toFixed(1)} %)</p>
            </div>
            <div className="bg-white rounded-xl border border-[color:var(--color-border)] p-4">
              <p className="text-sm font-semibold mb-2">Par type de fichier</p>
              <ul className="space-y-1.5 text-sm">
                {stats?.parType.length === 0 && <li className="text-[color:var(--color-muted)] text-xs">Aucun fichier</li>}
                {stats?.parType.map((t) => (
                  <li key={t.categorie} className="flex justify-between"><span>{t.categorie} <span className="text-xs text-[color:var(--color-muted)]">({t.nombre})</span></span><span className="text-[color:var(--color-muted)]">{taille(Number(t.taille))}</span></li>
                ))}
              </ul>
            </div>
            <button onClick={() => { setCorbeille((v) => !v); setDossierId(null); }} className={cn(btnSecondary, "w-full")}>
              <Trash2 size={15} /> {corbeille ? "Quitter la corbeille" : `Corbeille (${taille(stats?.corbeille ?? 0)})`}
            </button>
          </aside>
        </div>
      </div>

      <Modal open={!!preview} onClose={() => { if (preview) URL.revokeObjectURL(preview.url); setPreview(null); }} title={preview?.f.nom ?? ""} size="xl">
        {preview && (preview.f.mime?.startsWith("image/") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.url} alt={preview.f.nom} className="max-h-[70vh] mx-auto" />
        ) : (
          <iframe src={preview.url} title={preview.f.nom} className="w-full h-[70vh] rounded-lg border" />
        ))}
      </Modal>
    </ERPLayout>
  );
}
