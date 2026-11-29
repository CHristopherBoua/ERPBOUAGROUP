"use client";

import { useMemo, useState } from "react";
import { type LucideIcon, Plus, Trash2, Loader2, AlertCircle } from "lucide-react";
import { ERPLayout } from "@/components/layout/ERPLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchBar, FilterSelect } from "@/components/ui/SearchBar";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { Modal, inputClass, btnPrimary, btnSecondary } from "@/components/ui/Modal";
import { useResource } from "@/lib/useApi";
import { useAuth, type ModuleKey } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { filiales } from "@/lib/data/store";
import { cn } from "@/lib/cn";

export type Row = { id: number | string; [k: string]: unknown };

export type Column = {
  key: string;
  label: string;
  render?: (row: Row) => React.ReactNode;
  className?: string;
  /** Valeur exportée (par défaut : la valeur brute). */
  exportValue?: (row: Row) => unknown;
};

export type Field = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number" | "date" | "datetime" | "select" | "email" | "tel" | "url" | "checkbox" | "tags" | "filiale";
  options?: { value: string; label: string }[];
  required?: boolean;
  wide?: boolean;
  placeholder?: string;
};

export type Filter = { name: string; label: string; options: { value: string; label: string }[] };

type Props = {
  resource: string;
  title: string;
  pageTitle: string;
  subtitle?: (rows: Row[]) => string;
  icon: LucideIcon;
  module: ModuleKey;
  columns: Column[];
  fields: Field[];
  filters?: Filter[];
  defaults?: Record<string, unknown>;
  kpis?: (rows: Row[]) => { label: string; value: string | number; tone?: "orange" | "green" | "red" | "blue" | "gold" }[];
  rowActions?: (row: Row, reload: () => void) => React.ReactNode;
  newLabel?: string;
  searchPlaceholder?: string;
  /** Contenu additionnel affiché dans la fenêtre d'édition (historique, pièces…). */
  editExtra?: (row: Row) => React.ReactNode;
  initialQuery?: string;
  /** Bloc libre affiché sous les indicateurs (ex. composeur d'appel). */
  extra?: (ctx: { reload: () => void; create: (b: Record<string, unknown>) => Promise<Row> }) => React.ReactNode;
};

const tones = {
  orange: "border-[#FFD0B0] bg-[#FFF0E8] text-[color:var(--color-primary-dark)]",
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  red: "border-red-200 bg-red-50 text-red-700",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  gold: "border-amber-200 bg-amber-50 text-amber-700",
};

function toInputValue(field: Field, v: unknown): string {
  if (v === null || v === undefined) return "";
  if (field.type === "datetime" && typeof v === "string") return v.slice(0, 16);
  if (field.type === "tags" && Array.isArray(v)) return v.join(", ");
  return String(v);
}

export function ResourcePage(props: Props) {
  const { resource, columns, fields, filters = [], module } = props;
  const { can, user } = useAuth();
  const { rows, loading, error, reload, create, update, remove } = useResource<Row>(resource);
  const [search, setSearch] = useState(() => props.initialQuery ?? (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") ?? "" : ""));
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canWrite = can(module) && !user?.lectureSeule;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !Object.values(r).some((v) => typeof v === "string" && v.toLowerCase().includes(q))) return false;
      return Object.entries(filterValues).every(([k, v]) => !v || String(r[k] ?? "") === v);
    });
  }, [rows, search, filterValues]);

  const openNew = () => {
    setEditing({ id: "" });
    setForm({ ...(props.defaults ?? {}) });
    setFormError(null);
  };

  const openEdit = (row: Row) => {
    setEditing(row);
    setForm({ ...row });
    setFormError(null);
  };

  const close = () => setEditing(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFormError(null);
    const body: Record<string, unknown> = {};
    for (const f of fields) {
      let v = form[f.name];
      if (f.type === "number") v = v === "" || v === undefined || v === null ? null : Number(v);
      if (f.type === "checkbox") v = !!v;
      if (f.type === "tags") v = typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v ?? [];
      if ((f.type === "date" || f.type === "datetime" || f.type === "select" || f.type === "filiale") && v === "") v = null;
      body[f.name] = v;
    }
    try {
      if (editing.id === "") await create(body);
      else await update(editing.id, body);
      close();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.firstMessage : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  };

  const destroy = async () => {
    if (!editing || editing.id === "") return;
    if (!confirm("Supprimer définitivement cet élément ?")) return;
    try {
      await remove(editing.id);
      close();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.firstMessage : "Suppression impossible");
    }
  };

  const exportCols = columns.map((c) => ({ key: c.key, label: c.label, value: c.exportValue ?? ((r: Row) => r[c.key]) }));
  const kpis = props.kpis?.(rows) ?? [];

  return (
    <ERPLayout title={props.pageTitle}>
      <div className="max-w-[1600px] space-y-5">
        <PageHeader
          title={props.title}
          subtitle={props.subtitle ? props.subtitle(rows) : `${rows.length} élément(s)`}
          icon={props.icon}
          actions={
            <>
              <ExportMenu rows={filtered} columns={exportCols} name={resource} title={props.title} />
              {canWrite && (
                <button onClick={openNew} className={btnPrimary}>
                  <Plus size={15} />
                  <span className="hidden sm:inline">{props.newLabel ?? "Nouveau"}</span>
                </button>
              )}
            </>
          }
        />

        {kpis.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {kpis.map((k) => (
              <div key={k.label} className={cn("rounded-xl border p-4", tones[k.tone ?? "orange"])}>
                <p className="text-2xl font-bold leading-tight">{k.value}</p>
                <p className="text-xs mt-1 opacity-80">{k.label}</p>
              </div>
            ))}
          </div>
        )}

        {props.extra?.({ reload, create })}

        <div className="flex flex-wrap items-center gap-3">
          <SearchBar value={search} onChange={setSearch} placeholder={props.searchPlaceholder ?? "Rechercher..."} className="w-full sm:w-72" />
          {filters.map((f) => (
            <FilterSelect
              key={f.name}
              value={filterValues[f.name] ?? ""}
              onChange={(v) => setFilterValues((s) => ({ ...s, [f.name]: v }))}
              options={[{ value: "", label: f.label }, ...f.options]}
            />
          ))}
          <span className="text-sm text-[color:var(--color-muted)] ml-auto">{filtered.length} résultat(s)</span>
        </div>

        <div className="bg-white rounded-xl border border-[color:var(--color-border)] overflow-x-auto">
          {loading && rows.length === 0 ? (
            <div className="py-16 flex justify-center text-[color:var(--color-muted)]">
              <Loader2 className="animate-spin" />
            </div>
          ) : error ? (
            <div className="py-12 flex flex-col items-center gap-2 text-red-600 text-sm">
              <AlertCircle size={20} /> {error}
              <button onClick={reload} className={btnSecondary}>Réessayer</button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-[color:var(--color-border)] text-xs uppercase tracking-wider text-[color:var(--color-muted)]">
                  {columns.map((c) => (
                    <th key={c.key} className={cn("text-left font-semibold px-4 py-2.5 whitespace-nowrap", c.className)}>{c.label}</th>
                  ))}
                  {props.rowActions && <th className="px-4 py-2.5" />}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={String(r.id)}
                    onClick={() => openEdit(r)}
                    className="border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50 cursor-pointer"
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={cn("px-4 py-2.5 align-middle", c.className)}>
                        {c.render ? c.render(r) : String(r[c.key] ?? "—")}
                      </td>
                    ))}
                    {props.rowActions && (
                      <td className="px-4 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {props.rowActions(r, reload)}
                      </td>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={columns.length + 1} className="py-12 text-center text-[color:var(--color-muted)]">
                      Aucun résultat
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={!!editing}
        onClose={close}
        size="lg"
        title={editing?.id === "" ? props.newLabel ?? "Nouveau" : canWrite ? "Modifier" : "Détail"}
        footer={
          <>
            {canWrite && editing?.id !== "" && (
              <button type="button" onClick={destroy} className={cn(btnSecondary, "mr-auto text-red-600")}>
                <Trash2 size={14} /> Supprimer
              </button>
            )}
            <button type="button" onClick={close} className={btnSecondary}>Fermer</button>
            {canWrite && (
              <button type="submit" form="resource-form" disabled={saving} className={btnPrimary}>
                {saving && <Loader2 size={14} className="animate-spin" />} Enregistrer
              </button>
            )}
          </>
        }
      >
        <form id="resource-form" onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fields.map((f) => (
            <label key={f.name} className={cn("block", (f.wide || f.type === "textarea") && "sm:col-span-2", f.type === "checkbox" && "flex items-center gap-2")}>
              {f.type !== "checkbox" && (
                <span className="block text-xs font-medium text-[color:var(--color-muted)] mb-1">
                  {f.label}
                  {f.required && " *"}
                </span>
              )}
              {f.type === "textarea" ? (
                <textarea
                  rows={4}
                  disabled={!canWrite}
                  className={inputClass}
                  value={toInputValue(f, form[f.name])}
                  onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                />
              ) : f.type === "select" || f.type === "filiale" ? (
                <select
                  disabled={!canWrite}
                  required={f.required}
                  className={inputClass}
                  value={toInputValue(f, form[f.name])}
                  onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                >
                  <option value="">—</option>
                  {(f.type === "filiale" ? filiales.map((x) => ({ value: x.nom, label: x.nom })) : f.options ?? []).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : f.type === "checkbox" ? (
                <>
                  <input
                    type="checkbox"
                    disabled={!canWrite}
                    checked={!!form[f.name]}
                    onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.checked }))}
                    className="accent-[color:var(--color-primary)]"
                  />
                  <span className="text-sm">{f.label}</span>
                </>
              ) : (
                <input
                  type={f.type === "datetime" ? "datetime-local" : f.type === "tags" ? "text" : f.type ?? "text"}
                  disabled={!canWrite}
                  required={f.required}
                  placeholder={f.placeholder ?? (f.type === "tags" ? "séparés par des virgules" : undefined)}
                  step={f.type === "number" ? "any" : undefined}
                  className={inputClass}
                  value={toInputValue(f, form[f.name])}
                  onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
                />
              )}
            </label>
          ))}
          {formError && <p className="sm:col-span-2 text-sm text-red-600">{formError}</p>}
        </form>
        {editing && editing.id !== "" && props.editExtra && <div className="mt-4">{props.editExtra(editing)}</div>}
      </Modal>
    </ERPLayout>
  );
}

/** Pastille colorée à partir d'un dictionnaire valeur → [libellé, classes]. */
export function Pill({ value, map }: { value: unknown; map: Record<string, [string, string]> }) {
  const [label, cls] = map[String(value)] ?? [String(value ?? "—"), "bg-gray-100 text-gray-600"];
  return <span className={cn("inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap", cls)}>{label}</span>;
}

export const fmtDate = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString("fr-FR") : "—");
export const fmtDateTime = (v: unknown) =>
  v ? new Date(String(v)).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—";
export const fmtMoney = (v: unknown, devise = "FCFA") =>
  v === null || v === undefined || v === "" ? "—" : `${Number(v).toLocaleString("fr-FR")} ${devise}`;
export const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));
