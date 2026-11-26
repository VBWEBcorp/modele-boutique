import type { Metadata } from "next";
import Catalog, { isFiltered, parseCatalogParams } from "@/components/shop/Catalog";
import { routes } from "@/lib/routes";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = parseCatalogParams(await searchParams);
  const settings = await getSettings();
  const page = parseInt(params.page || "1", 10) || 1;
  return pageMetadata({
    title: params.q ? `Recherche : ${params.q}` : page > 1 ? `Boutique, page ${page}` : "Boutique : tous nos produits",
    description: `Tous les produits ${settings.name} : livraison rapide, paiement sécurisé et retours sous ${settings.returns.days} jours.`,
    path: page > 1 && !isFiltered(params) ? `${routes.shop()}?page=${page}` : routes.shop(),
    // Recherche et tris : utiles au visiteur, mais des doublons pour Google.
    noindex: isFiltered(params),
  });
}

export default async function ShopPage({ searchParams }: Props) {
  return <Catalog params={parseCatalogParams(await searchParams)} />;
}
