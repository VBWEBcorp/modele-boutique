"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductCardData } from "@/lib/catalog";
import ProductCard from "./ProductCard";

/** Rangée de produits défilante : au doigt sur mobile, flèches au survol sur ordinateur. */
export default function ProductCarousel({ products }: { products: ProductCardData[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      setCanLeft(el.scrollLeft > 10);
      setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  function scroll(dir: -1 | 1) {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: "smooth" });
  }

  if (products.length === 0) return null;

  // Flèches réservées aux écrans larges : sur mobile on fait défiler au doigt,
  // et des flèches débordant du bord élargiraient la page.
  const arrow = "absolute top-1/3 z-10 hidden h-10 w-10 items-center sm:flex justify-center rounded-full border border-gray-200 bg-white/90 text-gray-600 opacity-0 shadow-lg backdrop-blur transition-all hover:scale-110 hover:text-gray-900 focus-visible:opacity-100 group-hover/carousel:opacity-100";

  return (
    <div className="group/carousel relative">
      {canLeft && (
        <button type="button" aria-label="Produits précédents" onClick={() => scroll(-1)} className={`${arrow} left-0 -translate-x-1/2`}>
          <ChevronLeft size={18} />
        </button>
      )}
      {canRight && (
        <button type="button" aria-label="Produits suivants" onClick={() => scroll(1)} className={`${arrow} right-0 translate-x-1/2`}>
          <ChevronRight size={18} />
        </button>
      )}
      <ul ref={ref} className="scrollbar-hide -mx-4 flex snap-x gap-5 overflow-x-auto scroll-smooth px-4 pb-2">
        {products.map((p) => (
          <li key={p.id} className="w-[220px] shrink-0 snap-start sm:w-[280px]">
            <ProductCard product={p} sizes="280px" />
          </li>
        ))}
      </ul>
    </div>
  );
}
