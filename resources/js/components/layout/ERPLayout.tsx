"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, WifiOff } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useAuth } from "@/lib/auth";

type ERPLayoutProps = {
  children: React.ReactNode;
  title: string;
};

export function ERPLayout({ children, title }: ERPLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { status, error, refreshData } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  if (status !== "ready") {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-[color:var(--background)] text-[color:var(--color-muted)] text-sm">
        {status === "error" ? (
          <>
            <WifiOff size={28} className="text-[color:var(--color-danger)]" />
            <p className="text-[color:var(--color-foreground)] font-medium">Impossible de charger l&apos;ERP</p>
            <p>{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 rounded-lg bg-[color:var(--color-primary)] text-white"
            >
              Réessayer
            </button>
          </>
        ) : (
          <>
            <Loader2 size={28} className="animate-spin text-[color:var(--color-primary)]" />
            Chargement des données…
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[color:var(--background)]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} onRefresh={refreshData} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
