"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, Bell, RefreshCw, LogOut, User, Users, WifiOff, ShieldAlert, Download } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { CommandPalette } from "./CommandPalette";
import { NotificationBell } from "./NotificationBell";
import { DATASET_BY_PATH, kpis } from "@/lib/data/store";
import { exportCsv, exportExcel, exportPdf } from "@/lib/export";

type TopbarProps = {
  onMenuClick: () => void;
  title: string;
  onRefresh?: () => Promise<void>;
};

export function Topbar({ onMenuClick, title, onRefresh }: TopbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  const dataset = DATASET_BY_PATH[pathname];

  // Raccourci clavier Ctrl+K / ⌘K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Indicateur hors ligne (PWA)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen && !exportOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen, exportOpen]);

  const refresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const doLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className="h-14 bg-white border-b border-[color:var(--color-border)] flex items-center px-4 gap-2 shrink-0">
      <button
        onClick={onMenuClick}
        className="lg:hidden text-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label="Menu"
      >
        <Menu size={20} />
      </button>

      <h1 className="font-semibold text-[color:var(--color-foreground)] text-sm lg:text-base truncate">{title}</h1>

      {!online && (
        <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2 py-1 rounded-full">
          <WifiOff size={12} /> Hors ligne — consultation seule
        </span>
      )}

      <div className="flex-1" />

      {/* Recherche globale */}
      <button
        onClick={() => setPaletteOpen(true)}
        className="hidden md:flex items-center gap-2 bg-gray-100 hover:bg-gray-200 rounded-lg px-3 py-1.5 w-64 text-sm text-[color:var(--color-muted)] transition-colors"
      >
        <Search size={14} className="shrink-0" />
        <span className="flex-1 text-left">Rechercher…</span>
        <kbd className="text-[10px] font-semibold bg-white border border-[color:var(--color-border)] rounded px-1.5 py-0.5">Ctrl K</kbd>
      </button>
      <button
        onClick={() => setPaletteOpen(true)}
        className="md:hidden p-1.5 rounded-lg text-[color:var(--color-muted)] hover:bg-gray-100"
        aria-label="Rechercher"
      >
        <Search size={18} />
      </button>

      <div ref={menuRef} className="flex items-center gap-1">
        {/* Export de l'écran courant */}
        {dataset && (
          <div className="relative">
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="p-1.5 rounded-lg text-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] hover:bg-gray-100"
              title="Exporter ce tableau"
            >
              <Download size={17} />
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-white border border-[color:var(--color-border)] rounded-xl shadow-lg z-40 py-1 text-sm">
                <button className="w-full text-left px-3 py-2 hover:bg-gray-50" onClick={() => { exportExcel(dataset.rows, dataset.label); setExportOpen(false); }}>Excel (.xls)</button>
                <button className="w-full text-left px-3 py-2 hover:bg-gray-50" onClick={() => { exportCsv(dataset.rows, dataset.label); setExportOpen(false); }}>CSV</button>
                <button className="w-full text-left px-3 py-2 hover:bg-gray-50" onClick={() => { exportPdf(dataset.rows, title); setExportOpen(false); }}>PDF (impression)</button>
              </div>
            )}
          </div>
        )}

        <button
          onClick={refresh}
          className="p-1.5 rounded-lg text-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] hover:bg-gray-100"
          title="Actualiser les données"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        </button>

        <Link
          href="/alertes"
          className="relative p-1.5 rounded-lg text-[color:var(--color-muted)] hover:text-[color:var(--color-foreground)] hover:bg-gray-100"
          title="Centre d'alertes"
        >
          <ShieldAlert size={18} />
          {!!kpis.alertesCritiques && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[color:var(--color-danger)] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {kpis.alertesCritiques}
            </span>
          )}
        </Link>

        <NotificationBell />

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="w-8 h-8 rounded-full bg-[color:var(--color-primary)] flex items-center justify-center text-white text-xs font-bold uppercase ml-1"
            aria-label="Mon compte"
          >
            {user?.initiales}
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white border border-[color:var(--color-border)] rounded-xl shadow-lg z-40 py-1 text-sm">
              <div className="px-3 py-2 border-b border-[color:var(--color-border)]">
                <p className="font-medium truncate">{user?.name}</p>
                <p className="text-xs text-[color:var(--color-muted)] truncate">{user?.email}</p>
                <p className="text-xs text-[color:var(--color-primary)] mt-0.5">{user?.roleLabel}{user?.lectureSeule && " · lecture seule"}</p>
              </div>
              <Link href="/compte" className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50"><User size={14} /> Profil & sécurité</Link>
              {!user?.estSousUtilisateur && (
                <Link href="/compte/sous-utilisateurs" className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50"><Users size={14} /> Sous-utilisateurs</Link>
              )}
              <Link href="/alertes" className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50"><Bell size={14} /> Centre d&apos;alertes</Link>
              <button onClick={doLogout} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 text-red-600 border-t border-[color:var(--color-border)]">
                <LogOut size={14} /> Se déconnecter
              </button>
            </div>
          )}
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  );
}
