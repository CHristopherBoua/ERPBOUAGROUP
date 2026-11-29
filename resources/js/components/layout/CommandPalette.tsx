"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, Loader2, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { flatPages } from "@/lib/nav";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Result = { type: string; module: string; titre: string; sousTitre: string; lien: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Palette Ctrl+K : pages de l'ERP + recherche dans les données (employés, contacts, factures…). */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { can } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const pages = useMemo(() => flatPages(can), [can]);
  const pageMatches = useMemo(() => {
    const t = norm(q.trim());
    if (!t) return pages.slice(0, 8);
    return pages.filter((p) => norm(`${p.label} ${p.section} ${p.keywords}`).includes(t)).slice(0, 8);
  }, [q, pages]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQ("");
      setResults([]);
    }
  }, [open]);

  // Recherche serveur (debounce 250 ms)
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
      return;
    }
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const res = await api<{ data: Result[] }>("recherche", { query: { q: t } });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  const items = [
    ...pageMatches.map((p) => ({ key: `p-${p.href}`, href: p.href, title: p.label, sub: p.section || "Page", Icon: p.icon, kind: "Page" })),
    ...results.map((r, i) => ({ key: `r-${i}`, href: r.lien, title: r.titre, sub: r.sousTitre, Icon: FileText, kind: r.type })),
  ];

  // Garde la sélection dans les bornes quand la liste change.
  const current = Math.min(active, Math.max(items.length - 1, 0));

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(Math.min(current + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(current - 1, 0));
    } else if (e.key === "Enter" && items[current]) {
      go(items[current].href);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center p-4 pt-[10vh]" onMouseDown={onClose}>
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 border-b border-[color:var(--color-border)]">
          <Search size={18} className="text-[color:var(--color-muted)]" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            placeholder="Page, employé, client, facture, contrat, ticket…"
            className="flex-1 py-4 outline-none text-sm bg-transparent"
          />
          {loading && <Loader2 size={16} className="animate-spin text-[color:var(--color-muted)]" />}
          <kbd className="text-[10px] font-semibold border border-[color:var(--color-border)] rounded px-1.5 py-0.5 text-[color:var(--color-muted)]">Échap</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto py-2">
          {items.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-[color:var(--color-muted)]">
              {q.trim().length < 2 ? "Tapez pour rechercher" : "Aucun résultat"}
            </p>
          )}
          {items.map((it, i) => (
            <button
              key={it.key}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(it.href)}
              className={cn("w-full flex items-center gap-3 px-4 py-2.5 text-left", i === current && "bg-[#FFF0E8]")}
            >
              <it.Icon size={16} className="text-[color:var(--color-primary)] shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{it.title}</p>
                <p className="text-xs text-[color:var(--color-muted)] truncate">{it.sub}</p>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-[color:var(--color-muted)]">{it.kind}</span>
              {i === current && <CornerDownLeft size={14} className="text-[color:var(--color-muted)]" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
