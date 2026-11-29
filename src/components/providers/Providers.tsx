"use client";

import { useEffect } from "react";
import { AuthProvider } from "@/lib/auth";

/** Fournisseurs globaux : session + service worker (PWA, hors ligne, notifications push). */
export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);

  return <AuthProvider>{children}</AuthProvider>;
}
