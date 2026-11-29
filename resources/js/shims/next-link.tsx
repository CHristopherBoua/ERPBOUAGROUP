/** Équivalent Inertia de `next/link` : navigation sans rechargement complet. */
import { Link as InertiaLink } from "@inertiajs/react";
import type { AnchorHTMLAttributes, ComponentProps } from "react";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

export default function Link({ href, prefetch: _prefetch, scroll: _scroll, replace, children, ...rest }: Props) {
  // Liens externes, ancres et nouvelles fenêtres : simple balise <a>.
  if (/^(https?:|mailto:|tel:|#)/.test(href) || rest.target === "_blank") {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <InertiaLink href={href} replace={replace} {...(rest as Omit<ComponentProps<typeof InertiaLink>, "href">)}>
      {children}
    </InertiaLink>
  );
}
