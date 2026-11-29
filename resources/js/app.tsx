import "../css/app.css";
import type { ReactNode } from "react";
import { createInertiaApp } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { Providers } from "@/components/providers/Providers";

type PageModule = { default: { (props: Record<string, unknown>): ReactNode; layout?: (page: ReactNode) => ReactNode } };

// Chaque écran est un fichier resources/js/pages/<chemin>/page.tsx ; le nom Inertia est <chemin>.
const pages = import.meta.glob<PageModule>("./pages/**/page.tsx");

createInertiaApp({
  title: (title) => (title ? `${title} — BOUA Group ERP` : "BOUA Group ERP"),
  resolve: async (name) => {
    const loader = pages[`./pages/${name}/page.tsx`];
    if (!loader) throw new Error(`Écran inconnu : ${name}`);
    const page = (await loader()).default;
    // Mise en page persistante : la session et les données restent chargées d'un écran à l'autre.
    page.layout ??= (child: ReactNode) => <Providers>{child}</Providers>;
    return page;
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
  progress: { color: "#DC5E13" },
});
