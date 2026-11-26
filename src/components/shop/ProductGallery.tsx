"use client";

import Image from "next/image";
import { useRef, useState } from "react";

interface GalleryImage {
  url: string;
  alt: string;
}

/**
 * Galerie de la fiche produit.
 * Mobile : défilement au doigt (scroll-snap natif, aucune bibliothèque).
 * Bureau : grande image et vignettes.
 * La première image est chargée en priorité : c'est l'élément LCP de la page.
 */
export default function ProductGallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  function go(i: number) {
    setActive(i);
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
  }

  return (
    <div className="md:sticky md:top-24">
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          if (i !== active) setActive(i);
        }}
        className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto rounded-2xl bg-gray-50 md:overflow-hidden"
        aria-roledescription="carrousel"
        aria-label={`Photos de ${name}`}
      >
        {images.map((img, i) => (
          <div key={img.url + i} className="relative aspect-square w-full shrink-0 snap-center">
            <Image
              src={img.url}
              alt={img.alt || name}
              fill
              priority={i === 0}
              fetchPriority={i === 0 ? "high" : undefined}
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <>
          <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
            {images.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-gray-900" : "w-1.5 bg-gray-300"}`} />
            ))}
          </div>
          <div className="mt-3 hidden grid-cols-5 gap-2 md:grid">
            {images.map((img, i) => (
              <button
                key={img.url + i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Voir la photo ${i + 1}`}
                aria-current={i === active}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${
                  i === active ? "border-gray-900" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={img.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
