import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Fil d'Ariane visible. Son équivalent schema.org (BreadcrumbList) est émis
 * par la page dans son bloc JSON-LD unique, via `breadcrumbLd`.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: "Accueil", href: "/" }, ...items];
  return (
    <nav aria-label="Fil d'Ariane" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-gray-400">
        {all.map((item, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={12} className="text-gray-300" aria-hidden />}
            {item.href && i < all.length - 1 ? (
              <Link href={item.href} className="transition hover:text-gray-700">
                {item.label}
              </Link>
            ) : (
              <span aria-current={i === all.length - 1 ? "page" : undefined} className="font-medium text-gray-600">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Convertit un fil d'Ariane en entrées pour `breadcrumbLd` (accueil compris). */
export function crumbsToLd(items: Crumb[]): { name: string; path: string }[] {
  return [{ label: "Accueil", href: "/" }, ...items]
    .filter((c): c is Required<Crumb> => Boolean(c.href))
    .map((c) => ({ name: c.label, path: c.href }));
}
