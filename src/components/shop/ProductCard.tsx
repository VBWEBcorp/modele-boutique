import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import type { ProductCardData } from "@/lib/catalog";
import { routes } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";

/**
 * Carte produit. Composant serveur : aucun JavaScript envoyé au navigateur.
 * `priority` sur les 4 premières cartes visibles (image LCP du catalogue).
 */
export default function ProductCard({
  product,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  product: ProductCardData;
  priority?: boolean;
  sizes?: string;
}) {
  const discount = product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : 0;

  return (
    <Link href={routes.product(product.slug)} className="group block">
      <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-2xl bg-gray-50">
        {product.image ? (
          <>
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes={sizes}
              className={`object-cover transition-all duration-500 ${
                product.hoverImage ? "group-hover:opacity-0" : "group-hover:scale-105"
              }`}
            />
            {product.hoverImage && (
              <Image
                src={product.hoverImage.url}
                alt=""
                fill
                sizes={sizes}
                className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-gray-200">
            <ShoppingBag size={40} aria-hidden />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discount > 0 && (
            <span className="rounded-lg bg-gray-900 px-2.5 py-1 text-[11px] font-semibold text-white">-{discount}%</span>
          )}
          {product.isNew && discount === 0 && (
            <span className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-gray-900 backdrop-blur">
              Nouveau
            </span>
          )}
        </div>
        {!product.inStock && (
          <span className="absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-gray-600 backdrop-blur">
            Épuisé
          </span>
        )}
      </div>

      {product.category && (
        <p className="mb-0.5 text-[11px] font-medium uppercase tracking-wider text-gray-400">{product.category.name}</p>
      )}
      <h3 className="line-clamp-2 text-[14px] font-medium text-gray-900 transition group-hover:text-gray-600">
        {product.name}
      </h3>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-[15px] font-bold text-gray-900">
          {product.priceFrom && <span className="text-[12px] font-normal text-gray-500">dès </span>}
          {formatPrice(product.price)}
        </span>
        {product.compareAtPrice && (
          <span className="text-[13px] text-gray-400 line-through">{formatPrice(product.compareAtPrice)}</span>
        )}
      </div>
      {product.lowStock && <p className="mt-1 text-[12px] font-medium text-amber-600">Plus que quelques pièces</p>}
    </Link>
  );
}

/** Grille de cartes, partagée par le catalogue, les catégories et l'accueil. */
export function ProductGrid({ products, priorityCount = 0 }: { products: ProductCardData[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
