import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getCategories, getProductBySlug, relatedProducts, reviewSummary, toCard } from "@/lib/catalog";
import { priceRange, totalStock } from "@/lib/pricing";
import { routes } from "@/lib/routes";
import { breadcrumbLd, graph, pageMetadata, productLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { stripHtml } from "@/lib/utils";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import JsonLd from "@/components/shop/JsonLd";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductPurchase from "@/components/shop/ProductPurchase";
import ProductReviews, { Stars } from "@/components/shop/ProductReviews";
import Reassurance from "@/components/shop/Reassurance";
import RecentlyViewed from "@/components/shop/RecentlyViewed";
import { ProductGrid } from "@/components/shop/ProductCard";

// Page régénérée au plus toutes les 5 minutes ; l'admin la rafraîchit
// immédiatement à chaque enregistrement du produit (revalidatePath).
export const revalidate = 300;

// Liste vide : chaque page est générée à sa première visite puis servie depuis
// le cache (sans cette fonction, Next la recalcule à chaque requête).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produit introuvable", robots: { index: false } };

  const image = product.images?.[0];
  return pageMetadata({
    title: product.seo?.metaTitle || product.name,
    description: product.seo?.metaDescription || product.shortDescription || stripHtml(product.description),
    path: routes.product(product.slug),
    image: image ? { url: image.url, width: 1000, height: 1000, alt: image.alt || product.name } : undefined,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [settings, categories, related, reviews] = await Promise.all([
    getSettings(),
    getCategories(),
    relatedProducts(product),
    siteConfig.features.reviews ? reviewSummary(String(product._id)) : Promise.resolve(null),
  ]);

  const category = categories.find((c) => c.id === String(product.category));
  const images = [...(product.images || [])]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((i) => ({ url: i.url, alt: i.alt || product.name }));
  const range = priceRange(product);
  const stock = totalStock(product);
  const card = toCard(product, new Map(categories.map((c) => [c.id, c])));

  const crumbs = [
    { label: "Boutique", href: routes.shop() },
    ...(category ? [{ label: category.name, href: routes.category(category.slug) }] : []),
    { label: product.name, href: routes.product(product.slug) },
  ];

  return (
    <>
      <JsonLd
        data={graph(
          productLd(
            {
              name: product.name,
              slug: product.slug,
              description: product.description,
              images: images.map((i) => i.url),
              sku: product.sku,
              gtin: product.gtin,
              brand: product.brand,
              category: category?.name,
              price: range.min,
              priceMax: range.max,
              inStock: stock > 0,
              rating: reviews ? { value: reviews.average, count: reviews.count } : undefined,
              reviews: reviews?.reviews.map((r) => ({ author: r.author, rating: r.rating, body: r.comment, date: r.date })),
            },
            settings
          ),
          breadcrumbLd(crumbsToLd(crumbs))
        )}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Breadcrumbs items={crumbs} />

        <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
          {images.length > 0 ? (
            <ProductGallery images={images} name={product.name} />
          ) : (
            <div className="aspect-square rounded-2xl bg-gray-50" />
          )}

          <div>
            {category && (
              <Link
                href={routes.category(category.slug)}
                className="text-[12px] font-semibold uppercase tracking-widest text-gray-400 transition hover:text-gray-600"
              >
                {category.name}
              </Link>
            )}
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{product.name}</h1>

            {reviews && reviews.count > 0 && (
              <a href="#avis" className="mt-2 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
                <Stars value={reviews.average} />
                <span>{reviews.count} avis</span>
              </a>
            )}

            {product.shortDescription && <p className="mt-3 leading-relaxed text-gray-500">{product.shortDescription}</p>}

            <ProductPurchase
              productId={String(product._id)}
              name={product.name}
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              stock={product.stock}
              variants={(product.variants || []).map((v) => ({
                name: v.name,
                options: v.options.map((o) => ({ value: o.value, priceModifier: o.priceModifier, stock: o.stock })),
              }))}
              card={card}
              wishlistEnabled={siteConfig.features.wishlist}
            />

            <div className="mt-8 rounded-2xl border border-gray-100 p-5">
              <Reassurance settings={settings} compact />
            </div>

            <div className="mt-10 border-t border-gray-100 pt-8">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Description</h2>
              <div className="prose prose-sm max-w-none text-gray-600" dangerouslySetInnerHTML={{ __html: product.description }} />
              {(product.sku || product.weight) && (
                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                  {product.sku && (
                    <>
                      <dt className="text-gray-400">Référence</dt>
                      <dd className="text-gray-700">{product.sku}</dd>
                    </>
                  )}
                  {product.weight ? (
                    <>
                      <dt className="text-gray-400">Poids</dt>
                      <dd className="text-gray-700">{product.weight} g</dd>
                    </>
                  ) : null}
                </dl>
              )}
            </div>
          </div>
        </div>
      </div>

      {reviews && <ProductReviews productId={String(product._id)} summary={reviews} />}

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="related-title">
          <div className="mb-6 flex items-end justify-between">
            <h2 id="related-title" className="text-xl font-bold text-gray-900">
              Vous aimerez aussi
            </h2>
            {category && (
              <Link href={routes.category(category.slug)} className="text-[13px] font-medium text-gray-500 hover:text-gray-900">
                Tout l&apos;univers {category.name}
              </Link>
            )}
          </div>
          <ProductGrid products={related} />
        </section>
      )}

      <RecentlyViewed excludeId={String(product._id)} />
    </>
  );
}
