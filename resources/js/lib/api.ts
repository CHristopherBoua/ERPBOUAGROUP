/**
 * Client HTTP vers l'API Laravel de la même application (Sanctum, jeton Bearer).
 * Par défaut l'API est sur le même domaine ; VITE_API_URL permet de pointer ailleurs.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");

const TOKEN_KEY = "boua_erp_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible (navigation privée) */
  }
}

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  /** Premier message de validation, ou le message général. */
  get firstMessage(): string {
    const first = Object.values(this.errors)[0]?.[0];
    return first ?? this.message;
  }
}

type Options = Omit<RequestInit, "body"> & {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
};

function buildUrl(path: string, query?: Options["query"]) {
  const url = new URL(`${API_URL}/api/${path.replace(/^\//, "")}`, window.location.origin);
  Object.entries(query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  });
  return url.toString();
}

/**
 * Mode hors ligne : chaque lecture réussie est mémorisée dans le Cache Storage du
 * navigateur ; sans réseau, la dernière version connue est servie (consultation seule).
 * Le cache est vidé à la déconnexion.
 */
const OFFLINE_CACHE = "boua-api-v1";

async function rememberResponse(url: string, text: string) {
  try {
    if (!("caches" in window)) return;
    const cache = await caches.open(OFFLINE_CACHE);
    await cache.put(url, new Response(text, { headers: { "Content-Type": "application/json", "X-Cached-At": new Date().toISOString() } }));
  } catch {
    /* quota ou navigation privée */
  }
}

async function cachedResponse(url: string): Promise<string | null> {
  try {
    if (!("caches" in window)) return null;
    const hit = await caches.match(url, { cacheName: OFFLINE_CACHE });
    return hit ? await hit.text() : null;
  } catch {
    return null;
  }
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const { body, query, headers, ...rest } = opts;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const token = getToken();
  const url = buildUrl(path, query);
  const isRead = !rest.method || rest.method === "GET";

  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(isForm || body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    if (isRead) {
      const cached = await cachedResponse(url);
      if (cached !== null) return safeJson(cached) as T;
    }
    throw new ApiError(0, isRead ? "Hors ligne : cette donnée n'a pas encore été consultée sur cet appareil." : "Hors ligne : l'enregistrement nécessite une connexion internet.");
  }

  if (res.status === 401 && token) {
    setToken(null);
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = `/login?expire=1`;
    }
  }

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const d = (data ?? {}) as { message?: string; errors?: Record<string, string[]> };
    throw new ApiError(res.status, d.message ?? `Erreur ${res.status}`, d.errors ?? {});
  }
  if (isRead && text) void rememberResponse(url, text);
  return data as T;
}

function safeJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Télécharge un fichier protégé (le jeton ne peut pas passer par un simple lien). */
export async function downloadFile(path: string, query?: Options["query"], fallbackName = "fichier") {
  const res = await fetch(buildUrl(path, query), {
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
  });
  if (!res.ok) throw new ApiError(res.status, "Téléchargement impossible");
  const blob = await res.blob();
  const dispo = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(dispo);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** URL d'aperçu (blob) pour afficher une image / un PDF protégé. */
export async function previewUrl(path: string): Promise<string> {
  const res = await fetch(buildUrl(path, { apercu: 1 }), {
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
  });
  if (!res.ok) throw new ApiError(res.status, "Aperçu impossible");
  return URL.createObjectURL(await res.blob());
}

export type Paginated<T> = { data: T[]; meta: { total: number; page: number; perPage: number; lastPage: number } };
