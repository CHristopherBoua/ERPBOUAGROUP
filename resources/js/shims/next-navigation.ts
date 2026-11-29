/**
 * Équivalents Inertia des fonctions `next/navigation` utilisées par les écrans
 * (repris de l'ancienne version Next.js). Vite redirige `next/navigation` ici.
 */
import { router as inertia, usePage } from "@inertiajs/react";

// Objet stable : les effets qui en dépendent ne sont pas relancés à chaque rendu.
const router = {
  push: (url: string) => inertia.visit(url),
  replace: (url: string) => inertia.visit(url, { replace: true }),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  refresh: () => inertia.reload(),
  prefetch: () => {},
};

export function useRouter() {
  return router;
}

export function usePathname(): string {
  return usePage().url.split("?")[0];
}

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams(usePage().url.split("?")[1] ?? "");
}

export function redirect(url: string): never {
  inertia.visit(url, { replace: true });
  throw new Error(`Redirection vers ${url}`);
}

export function notFound(): never {
  throw new Error("Page introuvable");
}
