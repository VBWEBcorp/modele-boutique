import Link from "next/link";
import type { BannerData } from "@/lib/marketing";

/** Bandeau défilant (Admin > Marketing). Rendu serveur : présent dès le premier affichage. */
export default function PromoBanner({ banner }: { banner: BannerData }) {
  const marquee = (
    <div aria-hidden className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap" style={{ animationDuration: `${banner.speed}s` }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <span key={i} className="flex items-center gap-3 text-[13px] font-medium">
          <span className="h-1 w-1 rounded-full opacity-40" style={{ backgroundColor: banner.textColor }} />
          {banner.text}
        </span>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden py-2.5" style={{ backgroundColor: banner.backgroundColor, color: banner.textColor }}>
      {banner.linkUrl ? (
        <Link href={banner.linkUrl} className="block hover:opacity-90">
          <span className="sr-only">{banner.text}</span>
          {marquee}
        </Link>
      ) : (
        <>
          <p className="sr-only">{banner.text}</p>
          {marquee}
        </>
      )}
    </div>
  );
}
