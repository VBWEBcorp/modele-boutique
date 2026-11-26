import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Catalog, { isFiltered, parseCatalogParams } from "@/components/shop/Catalog";
import { getCategoryBySlug } from "@/lib/catalog";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { stripHtml } from "@/lib/utils";

type Props = {
  params: Promise<{ categorie: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Page catégorie : une vraie page indexable, avec son H1, son texte, son
 * titre et sa description SEO réglables dans l'admin. C'est elle qui se
 * positionne sur « pulls en laine », pas la fiche produit.
 */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ categorie }, sp, settings] = await Promise.all([params, searchParams, getSettings()]);
  const category = await getCategoryBySlug(categorie);
  if (!category) return { title: "Catégorie introuvable", robots: { index: false } };
  const p = parseCatalogParams(sp);
  const page = parseInt(p.page || "1", 10) || 1;
  const base = routes.category(category.slug);

  return pageMetadata({
    title: (category.seo?.metaTitle || category.name) + (page > 1 ? `, page ${page}` : ""),
    description:
      category.seo?.metaDescription ||
      (category.description ? stripHtml(category.description) : `${category.name} : la sélection ${settings.name}.`),
    path: page > 1 && !isFiltered(p) ? `${base}?page=${page}` : base,
    image: category.image ? { url: category.image, alt: category.name } : undefined,
    noindex: isFiltered(p),
  });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ categorie }, sp] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(categorie);
  if (!category) notFound();
  return <Catalog category={category} params={parseCatalogParams(sp)} />;
}
