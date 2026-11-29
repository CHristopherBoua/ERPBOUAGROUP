"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Notif = { id: number; titre: string; message: string | null; type: string; lien: string | null; luAt: string | null; createdAt: string };

const dot: Record<string, string> = {
  critique: "bg-red-500",
  alerte: "bg-amber-500",
  succes: "bg-emerald-500",
  info: "bg-blue-500",
};

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return new Date(iso).toLocaleDateString("fr-FR");
}

/** Cloche de notifications : interrogée toutes les 60 s (le push couvre l'application fermée). */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const res = await api<{ data: Notif[]; nonLues: number }>("notifications");
      setItems(res.data);
      setUnread(res.nonLues);
    } catch {
      /* hors ligne */
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const id = setInterval(load, 60_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const readAll = async () => {
    await api("notifications/lire-tout", { method: "POST" });
    setUnread(0);
    setItems((l) => l.map((n) => ({ ...n, luAt: n.luAt ?? new Date().toISOString() })));
  };

  const read = (n: Notif) => {
    if (!n.luAt) {
      api(`notifications/${n.id}/lire`, { method: "POST" }).catch(() => {});
      setUnread((u) => Math.max(0, u - 1));
      setItems((l) => l.map((x) => (x.id === n.id ? { ...x, luAt: new Date().toISOString() } : x)));
    }
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-1.5 rounded-lg text-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] hover:bg-gray-100"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[color:var(--color-accent)] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] bg-white border border-[color:var(--color-border)] rounded-xl shadow-lg z-40">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[color:var(--color-border)]">
            <p className="font-semibold text-sm">Notifications</p>
            {unread > 0 && (
              <button onClick={readAll} className="flex items-center gap-1 text-xs text-[color:var(--color-primary)] hover:underline">
                <CheckCheck size={13} /> Tout marquer comme lu
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-[color:var(--color-muted)]">Aucune notification</p>}
            {items.map((n) => (
              <Link
                key={n.id}
                href={n.lien ?? "#"}
                onClick={() => read(n)}
                className={cn("flex gap-3 px-4 py-3 border-b border-[color:var(--color-border)] last:border-0 hover:bg-gray-50", !n.luAt && "bg-[#FFF8F3]")}
              >
                <span className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", dot[n.type] ?? dot.info)} />
                <div className="min-w-0">
                  <p className={cn("text-sm truncate", !n.luAt && "font-semibold")}>{n.titre}</p>
                  {n.message && <p className="text-xs text-[color:var(--color-muted)] line-clamp-2">{n.message}</p>}
                  <p className="text-[10px] text-[color:var(--color-muted)] mt-1">{ago(n.createdAt)}</p>
                </div>
              </Link>
            ))}
          </div>
          <Link href="/compte#notifications" onClick={() => setOpen(false)} className="block text-center text-xs text-[color:var(--color-primary)] py-2.5 border-t border-[color:var(--color-border)] hover:bg-gray-50">
            Activer les notifications push
          </Link>
        </div>
      )}
    </div>
  );
}
