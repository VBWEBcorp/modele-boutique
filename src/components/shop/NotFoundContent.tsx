import Link from "next/link";
import { Search } from "lucide-react";
import { getCategories } from "@/lib/catalog";
import { c, getContents } from "@/lib/content";
import { routes } from "@/lib/routes";

/**
 * Contenu de la page 404 : une sortie utile plutôt qu'une impasse (recherche,
 * catégories, boutique). Uniquement des liens qui répondent.
 */
export default async function NotFoundContent() {
  const [cms, categories] = await Promise.all([getContents(["page_404_title", "page_404_subtitle", "page_404_cta"]), getCategories()]);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-[13px] font-semibold uppercase tracking-widest text-gray-400">Erreur 404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          {c(cms, "page_404_title", "Cette page n'existe pas (ou plus)")}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-gray-500">
          {c(cms, "page_404_subtitle", "Le produit a peut-être été retiré, ou l'adresse contient une faute de frappe.")}
        </p>

        <form action={routes.shop()} className="relative mx-auto mt-8 max-w-sm">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
          <label className="sr-only" htmlFor="q404">Rechercher un produit</label>
          <input
            id="q404"
            name="q"
            type="search"
            placeholder="Rechercher un produit"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
          />
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href={routes.shop()} className="rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
            {c(cms, "page_404_cta", "Voir la boutique")}
          </Link>
          <Link href="/" className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Accueil
          </Link>
        </div>

        {categories.length > 0 && (
          <ul className="mt-10 flex flex-wrap justify-center gap-2">
            {categories.slice(0, 8).map((cat) => (
              <li key={cat.id}>
                <Link href={routes.category(cat.slug)} className="block rounded-full bg-gray-100 px-4 py-2 text-[13px] font-medium text-gray-600 hover:bg-gray-200">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
