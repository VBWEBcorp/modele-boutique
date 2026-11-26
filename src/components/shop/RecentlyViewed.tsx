"use client";

import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/catalog";
import ProductCard from "./ProductCard";

const KEY = "recently_viewed";
const MAX = 12;

function read(): ProductCardData[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((p) => p && typeof p.slug === "string" && typeof p.id === "string") : [];
  } catch {
    return [];
  }
}

export function trackProductView(product: ProductCardData) {
  try {
    const list = [product, ...read().filter((p) => p.id !== product.id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // stockage indisponible (navigation privée) : sans conséquence
  }
}

/** « Vus récemment » : uniquement dans le navigateur du visiteur. */
export default function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const [products, setProducts] = useState<ProductCardData[]>([]);

  useEffect(() => {
    setProducts(read().filter((p) => p.id !== excludeId).slice(0, 4));
  }, [excludeId]);

  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-labelledby="recent-title">
      <h2 id="recent-title" className="mb-6 text-xl font-bold text-gray-900">
        Vus récemment
      </h2>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
        {products.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} sizes="(max-width: 768px) 50vw, 25vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
