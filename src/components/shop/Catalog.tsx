import Link from "next/link";
import { getCategories, listProducts, SORTS, type CategoryData, type SortKey } from "@/lib/catalog";
import { c, getContents } from "@/lib/content";
import { routes } from "@/lib/routes";
import { breadcrumbLd, graph, itemListLd } from "@/lib/seo";
import Breadcrumbs, { crumbsToLd } from "./Breadcrumbs";
import JsonLd from "./JsonLd";
import { ProductGrid } from "./ProductCard";
import SortSelect from "./SortSelect";

export interface CatalogParams {
  q?: string;
  tri?: string;
  page?: string;
  stock?: string;
}

export function parseCatalogParams(sp: Record<string, string | string[] | undefined>): CatalogParams {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return { q: one(sp.q)?.trim() || undefined, tri: one(sp.tri), page: one(sp.page), stock: one(sp.stock) };
}

export function isFiltered(p: CatalogParams): boolean {
  return Boolean(p.q || (p.tri && p.tri !== "nouveautes") || p.stock);
}

const isSort = (v?: string): v is SortKey => SORTS.some((s) => s.key === v);

/** Construit l'URL d'une page du catalogue en gardant les autres paramètres. */
function href(base: string, p: CatalogParams, patch: Partial<CatalogParams>) {
  const next = { ...p, ...patch };
  const qs = new URLSearchParams();
  if (next.q) qs.set("q", next.q);
  if (next.tri && next.tri !== "nouveautes") qs.set("tri", next.tri);
  if (next.stock) qs.set("stock", next.stock);
  if (next.page && next.page !== "1") qs.set("page", next.page);
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}

export default async function Catalog({ category, params }: { category?: CategoryData; params: CatalogParams }) {
  const base = category ? routes.category(category.slug) : routes.shop();
  const sort = isSort(params.tri) ? params.tri : "nouveautes";
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);

  const [categories, result, cms] = await Promise.all([
    getCategories(),
    listProducts({ categoryId: category?.id, q: params.q, sort, page, inStockOnly: params.stock === "1" }),
    getContents(["products_title", "products_subtitle"]),
  ]);

  const title = params.q ? `Résultats pour « ${params.q} »` : category ? category.name : c(cms, "products_title", "Boutique");
  const intro = category ? category.description : cms.products_subtitle;
  const crumbs = category
    ? [{ label: "Boutique", href: routes.shop() }, { label: category.name, href: base }]
    : [{ label: "Boutique", href: routes.shop() }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <JsonLd data={graph(breadcrumbLd(crumbsToLd(crumbs)), result.products.length > 0 && itemListLd(result.products))} />
      <Breadcrumbs items={crumbs} />

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
        {intro && !params.q && page === 1 && (
          <div className="prose mt-3 max-w-none text-[15px] text-gray-500" dangerouslySetInnerHTML={{ __html: intro }} />
        )}
      </header>

      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="lg:w-56 lg:shrink-0">
          <nav aria-label="Catégories">
            <h2 className="mb-3 hidden text-sm font-semibold text-gray-900 lg:block">Catégories</h2>
            <ul className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
              {[{ name: "Tout voir", slug: "", id: "all" }, ...categories].map((c) => {
                const active = c.slug ? category?.slug === c.slug : !category;
                return (
                  <li key={c.id} className="shrink-0">
                    <Link
                      href={c.slug ? routes.category(c.slug) : routes.shop()}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-full px-4 py-2 text-[13px] font-medium transition lg:rounded-lg lg:px-3 lg:py-1.5 ${
                        active
                          ? "bg-gray-900 text-white lg:bg-gray-100 lg:text-gray-900"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200 lg:bg-transparent lg:hover:bg-gray-50"
                      }`}
                    >
                      {c.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <section className="min-w-0 flex-1" aria-label="Produits">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              {result.total} produit{result.total > 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-3">
              <Link
                href={href(base, params, { stock: params.stock ? undefined : "1", page: undefined })}
                rel="nofollow"
                className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition ${
                  params.stock ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                En stock
              </Link>
              <SortSelect value={sort} />
            </div>
          </div>

          {result.products.length === 0 ? (
            <div className="rounded-2xl bg-gray-50 px-6 py-20 text-center">
              <p className="text-lg text-gray-500">Aucun produit ne correspond.</p>
              <Link href={routes.shop()} className="mt-4 inline-block text-sm font-medium text-gray-900 underline underline-offset-4">
                Voir toute la boutique
              </Link>
            </div>
          ) : (
            <ProductGrid products={result.products} priorityCount={4} />
          )}

          {result.pages > 1 && (
            <nav aria-label="Pagination" className="mt-12 flex justify-center gap-2">
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={href(base, params, { page: String(n) })}
                  aria-current={n === result.page ? "page" : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition ${
                    n === result.page ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
