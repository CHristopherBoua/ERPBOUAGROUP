import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BOUA Group ERP",
    short_name: "BOUA ERP",
    description: "Plateforme ERP intégrée du groupe BOUA",
    start_url: "/self-service",
    scope: "/",
    display: "standalone",
    background_color: "#1C0E02",
    theme_color: "#1C0E02",
    lang: "fr",
    icons: [
      { src: "/logo-boua.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Self-Service", url: "/self-service" },
      { name: "Centre d'alertes", url: "/alertes" },
      { name: "Tickets support", url: "/support/tickets" },
    ],
  };
}
