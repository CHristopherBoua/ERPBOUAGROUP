/* BOUA ERP — service worker
 * - Mode hors ligne : pages de l'application en « réseau d'abord, cache ensuite ».
 *   (Les données de l'API sont mises en cache par la page elle-même : src/lib/api.ts.)
 * - Notifications push : affichage même quand l'application est fermée.
 */
const VERSION = "v3";
const SHELL_CACHE = `boua-shell-${VERSION}`;
const SHELL = ["/", "/login", "/self-service", "/dashboard", "/logo-boua.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      // Conserve le cache de données géré par la page (boua-api-*), purge les anciennes coquilles.
      Promise.all(keys.filter((k) => k.startsWith("boua-shell-") && k !== SHELL_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Seules les ressources de l'application sont gérées ici : jamais l'API (/api), qui a son propre cache.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Pages : réseau d'abord ; ressources statiques Next : cache d'abord.
  if (url.pathname.startsWith("/build/")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/self-service")))
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "BOUA ERP", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "BOUA ERP", {
      body: data.body || "",
      icon: "/logo-boua.svg",
      badge: "/logo-boua.svg",
      tag: data.url || undefined,
      requireInteraction: data.type === "critique",
      data: { url: data.url || "/dashboard" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/dashboard";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) {
          c.navigate(target);
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
