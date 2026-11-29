"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";

type Query = Record<string, string | number | boolean | null | undefined>;

/**
 * Lecture d'un point d'API avec état de chargement / erreur et rechargement.
 * `path` null = requête désactivée.
 */
export function useApi<T>(path: string | null, query?: Query) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : null;
  const seq = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const id = ++seq.current;
    setLoading(true);
    try {
      const res = await api<T>(path, { query });
      if (id === seq.current) {
        setData(res);
        setError(null);
      }
    } catch (e) {
      if (id === seq.current) setError(e instanceof ApiError ? e.firstMessage : "Erreur de chargement");
    } finally {
      if (id === seq.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}

/** CRUD sur une ressource générique de l'API (config/erp.php). */
export function useResource<T extends { id: number | string }>(resource: string, query?: Query) {
  const { data, loading, error, reload, setData } = useApi<{ data: T[]; meta: { total: number } }>(resource, {
    per_page: 1000,
    ...query,
  });

  const create = useCallback(async (body: Partial<T> | Record<string, unknown>) => {
    const res = await api<{ data: T }>(resource, { method: "POST", body });
    setData((d) => (d ? { ...d, data: [res.data, ...d.data], meta: { total: d.meta.total + 1 } } : d));
    return res.data;
  }, [resource, setData]);

  const update = useCallback(async (id: T["id"], body: Partial<T> | Record<string, unknown>) => {
    const res = await api<{ data: T }>(`${resource}/${id}`, { method: "PUT", body });
    setData((d) => (d ? { ...d, data: d.data.map((r) => (r.id === id ? res.data : r)) } : d));
    return res.data;
  }, [resource, setData]);

  const remove = useCallback(async (id: T["id"]) => {
    await api(`${resource}/${id}`, { method: "DELETE" });
    setData((d) => (d ? { ...d, data: d.data.filter((r) => r.id !== id), meta: { total: d.meta.total - 1 } } : d));
  }, [resource, setData]);

  return { rows: data?.data ?? [], total: data?.meta.total ?? 0, loading, error, reload, create, update, remove };
}
