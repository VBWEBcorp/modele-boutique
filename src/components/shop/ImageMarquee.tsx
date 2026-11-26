import Image from "next/image";
import Link from "next/link";
import { routes } from "@/lib/routes";

interface MarqueeItem {
  url: string;
  alt: string;
  name: string;
  slug: string;
}

/**
 * Défilé de visuels produits (CSS pur, aucun JavaScript). La seconde copie,
 * qui sert à boucler, est masquée des lecteurs d'écran et du clavier.
 */
export default function ImageMarquee({ images, direction = "left", speed = 35 }: { images: MarqueeItem[]; direction?: "left" | "right"; speed?: number }) {
  if (images.length === 0) return null;

  return (
    <div className="overflow-hidden">
      <div
        className={`flex w-max gap-4 ${direction === "left" ? "animate-marquee" : "animate-marquee-reverse"}`}
        style={{ animationDuration: `${speed}s` }}
      >
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex gap-4" aria-hidden={copy === 1 || undefined}>
            {images.map((img) => (
              <li key={img.url} className="group w-[220px] shrink-0 sm:w-[280px]">
                <Link href={routes.product(img.slug)} tabIndex={copy === 1 ? -1 : undefined} className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100">
                  <Image
                    src={img.url}
                    alt={copy === 1 ? "" : img.alt || img.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="280px"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="absolute inset-x-0 bottom-0 translate-y-4 p-4 text-sm font-semibold text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    {img.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
