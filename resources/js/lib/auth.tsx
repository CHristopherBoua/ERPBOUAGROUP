"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { api, getToken, setToken } from "@/lib/api";
import { loadBootstrap } from "@/lib/data/store";

export type ModuleKey =
  | "dashboard" | "rh" | "finance" | "commercial" | "communication" | "stockage"
  | "secretariat" | "juridique" | "support_it" | "sysadmin" | "analytics" | "admin";

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  roleLabel: string;
  filialeId: number | null;
  filialeNom: string | null;
  parentId: number | null;
  estSousUtilisateur: boolean;
  modulesEffectifs: ModuleKey[];
  lectureSeule: boolean;
  telephone: string | null;
  poste: string | null;
  employeId: number | null;
  initiales: string;
  lastLoginAt: string | null;
};

type Status = "loading" | "anonymous" | "ready" | "error";

type AuthContextValue = {
  user: User | null;
  status: Status;
  error: string | null;
  /** Incrémenté après chaque rechargement des données : sert de clé pour remonter les pages. */
  dataVersion: number;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  can: (module: ModuleKey) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function clearOfflineCache() {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("boua-api")).map((k) => caches.delete(k)));
    }
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  const boot = useCallback(async () => {
    if (!getToken()) {
      setStatus("anonymous");
      return;
    }
    try {
      const [{ user }] = await Promise.all([api<{ user: User }>("auth/me"), loadBootstrap()]);
      setUser(user);
      setDataVersion((v) => v + 1);
      setStatus("ready");
      setError(null);
    } catch (e) {
      if (!getToken()) {
        setStatus("anonymous");
      } else {
        setError(e instanceof Error ? e.message : "Erreur de chargement");
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    // Chargement initial de la session à partir du jeton stocké.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    boot();
  }, [boot]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("auth/login", {
      method: "POST",
      body: { email, password, device: navigator.userAgent.slice(0, 90) },
    });
    setToken(res.token);
    setStatus("loading");
    await boot();
  }, [boot]);

  const logout = useCallback(async () => {
    try {
      await api("auth/logout", { method: "POST" });
    } catch {
      /* jeton déjà invalide */
    }
    setToken(null);
    await clearOfflineCache();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const refreshData = useCallback(async () => {
    await loadBootstrap();
    setDataVersion((v) => v + 1);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    status,
    error,
    dataVersion,
    login,
    logout,
    refreshData,
    can: (m) => !!user?.modulesEffectifs.includes(m),
  }), [user, status, error, dataVersion, login, logout, refreshData]);

  // Les écrans historiques calculent leurs indicateurs au rendu à partir des tableaux
  // hydratés : on ne les monte qu'une fois les données chargées, et on les remonte
  // entièrement (clé) après chaque rechargement.
  return (
    <AuthContext.Provider value={value}>
      {status === "loading" ? (
        <div className="h-screen flex flex-col items-center justify-center gap-3 bg-[color:var(--background)] text-[color:var(--color-muted)] text-sm">
          <Loader2 size={28} className="animate-spin text-[color:var(--color-primary)]" />
          Chargement des données…
        </div>
      ) : (
        <Fragment key={dataVersion}>{children}</Fragment>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
