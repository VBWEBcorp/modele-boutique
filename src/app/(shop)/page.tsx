import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, RotateCcw, ShieldCheck, Sparkles, Star, Truck, Headphones } from "lucide-react";
import { siteConfig } from "@/config/site";
import { featuredProducts, getCategories, latestProducts } from "@/lib/catalog";
import { c, getContents } from "@/lib/content";
import { connectDB } from "@/lib/db";
import { routes } from "@/lib/routes";
import { graph, organizationLd, pageMetadata, websiteLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/utils";
import Review from "@/models/Review";
import ImageMarquee from "@/components/shop/ImageMarquee";
import JsonLd from "@/components/shop/JsonLd";
import ProductCarousel from "@/components/shop/ProductCarousel";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return pageMetadata({
    title: `${settings.name} : ${siteConfig.tagline}`,
    description: settings.description,
    path: "/",
    absoluteTitle: true,
  });
}

/** Note moyenne réelle de la boutique : rien d'affiché tant qu'il n'y a pas d'avis. */
async function shopRating(): Promise<{ average: number; count: number } | null> {
  try {
    await connectDB();
    const [r] = await Review.aggregate<{ avg: number; count: number }>([
      { $match: { isApproved: true } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    return r && r.count >= 3 ? { average: r.avg, count: r.count } : null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const [settings, cms, categories, featured, latest, rating] = await Promise.all([
    getSettings(),
    getContents([
      "homepage_hero_badge",
      "homepage_hero_title_1",
      "homepage_hero_title_2",
      "homepage_hero_subtitle",
      "homepage_hero_cta_primary",
      "homepage_hero_cta_secondary",
      "homepage_featured_eyebrow",
      "homepage_featured_title",
      "homepage_latest_eyebrow",
      "homepage_latest_title",
      "homepage_trust_eyebrow",
      "homepage_trust_title",
      ...[1, 2, 3, 4].flatMap((i) => [`homepage_trust_${i}_title`, `homepage_trust_${i}_desc`]),
      "homepage_marquee_text",
    ]),
    getCategories(),
    featuredProducts(12),
    latestProducts(16),
    shopRating(),
  ]);

  const marquee = latest.filter((p) => p.image).map((p) => ({ url: p.image!.url, alt: p.image!.alt, name: p.name, slug: p.slug }));
  const freeFrom = settings.shipping.homeFreeThreshold;

  // Les avantages se modifient dans Admin > Contenu ; par défaut, ils disent
  // exactement ce que disent les réglages (seuil de livraison, délai de retour).
  const trustDefaults = [
    {
      icon: Truck,
      title: freeFrom > 0 ? `Livraison offerte dès ${formatPrice(freeFrom)}` : "Expédition rapide",
      desc: `Expédiée sous ${settings.shipping.handlingDays[1] || 1} jour ouvré, livrée en ${settings.shipping.transitDays[0]} à ${settings.shipping.transitDays[1]} jours.`,
      accent: "bg-blue-50 text-blue-600",
    },
    { icon: ShieldCheck, title: "Paiement sécurisé", desc: "Carte bancaire, Apple Pay et Google Pay, chiffrés par Stripe.", accent: "bg-emerald-50 text-emerald-600" },
    {
      icon: RotateCcw,
      title: `Retours sous ${settings.returns.days} jours`,
      desc: settings.returns.free ? "Retour gratuit, remboursement rapide." : "Vous changez d'avis ? Renvoyez simplement l'article.",
      accent: "bg-violet-50 text-violet-600",
    },
    { icon: Headphones, title: "Une vraie équipe", desc: "Une question ? Nous répondons nous-mêmes, sous 24 h ouvrées.", accent: "bg-amber-50 text-amber-600" },
  ];
  const trust = trustDefaults.map((t, i) => ({
    ...t,
    title: c(cms, `homepage_trust_${i + 1}_title`, t.title),
    desc: c(cms, `homepage_trust_${i + 1}_desc`, t.desc),
  }));

  return (
    <div>
      <JsonLd data={graph(organizationLd(settings), websiteLd(settings))} />

      {/* 1. Accroche */}
      <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden">
        <div className="dot-pattern absolute inset-0 opacity-40" aria-hidden />
        <div className="hero-glow absolute left-[10%] top-[-30%] h-[500px] w-[500px] rounded-full bg-violet-200/25 blur-[140px]" aria-hidden />
        <div className="hero-glow absolute bottom-[-20%] right-[5%] h-[400px] w-[400px] rounded-full bg-sky-200/20 blur-[120px]" style={{ animationDelay: "-3s" }} aria-hidden />

        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="mb-8 inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-1.5 text-[12px] font-medium text-white">
            <Sparkles size={12} className="text-amber-400" aria-hidden />
            {c(cms, "homepage_hero_badge", "Nouvelle collection disponible")}
          </p>

          <h1 className="text-5xl font-bold leading-[0.95] tracking-tight text-gray-900 sm:text-6xl md:text-7xl lg:text-[5.5rem]">
            {c(cms, "homepage_hero_title_1", "Des produits")}
            <br />
            <span className="bg-gradient-to-r from-gray-900 via-gray-500 to-gray-300 bg-clip-text text-transparent">
              {c(cms, "homepage_hero_title_2", "choisis avec soin")}
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-gray-500 sm:text-xl">
            {c(cms, "homepage_hero_subtitle", settings.description)}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={routes.shop()}
              className="group inline-flex items-center gap-2.5 rounded-2xl bg-gray-900 px-8 py-4 text-[15px] font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-gray-800 hover:shadow-xl hover:shadow-gray-900/20 active:translate-y-0"
            >
              {c(cms, "homepage_hero_cta_primary", "Découvrir la boutique")}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            {categories[0] && (
              <Link
                href={routes.category(categories[0].slug)}
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-4 text-[15px] font-medium text-gray-500 transition-colors hover:text-gray-900"
              >
                {c(cms, "homepage_hero_cta_secondary", categories[0].name)} <ArrowRight size={16} aria-hidden />
              </Link>
            )}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-gray-400">
            {rating && (
              <>
                <span className="flex items-center gap-1.5">
                  <span className="flex" aria-hidden>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} size={13} className="fill-amber-400 text-amber-400" />
                    ))}
                  </span>
                  {rating.average.toFixed(1).replace(".", ",")}/5 sur {rating.count} avis
                </span>
                <span className="hidden h-4 w-px bg-gray-200 sm:block" aria-hidden />
              </>
            )}
            {freeFrom > 0 && <span>Livraison offerte dès {formatPrice(freeFrom)}</span>}
            <span className="hidden h-4 w-px bg-gray-200 sm:block" aria-hidden />
            <span>Retours sous {settings.returns.days} jours</span>
          </div>
        </div>
      </section>

      {/* 2. Défilé de visuels */}
      {marquee.length >= 4 && (
        <section className="overflow-hidden py-12" aria-label="Aperçu des produits">
          <ImageMarquee images={marquee.slice(0, 8)} direction="left" speed={40} />
          {marquee.length > 8 && (
            <div className="mt-4">
              <ImageMarquee images={marquee.slice(8)} direction="right" speed={35} />
            </div>
          )}
        </section>
      )}

      {/* 3. Catégories */}
      {categories.length > 0 && (
        <nav aria-label="Catégories" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <ul className="scrollbar-hide flex items-center gap-3 overflow-x-auto pb-2">
            <li className="shrink-0">
              <Link href={routes.shop()} className="block rounded-full bg-gray-900 px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-gray-800">
                Tout voir
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id} className="shrink-0">
                <Link
                  href={routes.category(cat.slug)}
                  className="block rounded-full bg-gray-100 px-5 py-2.5 text-[13px] font-medium text-gray-700 transition hover:bg-gray-200"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* 4. Coups de cœur */}
      {featured.length > 0 && (
        <section className="bg-[#fafafa]" aria-labelledby="featured-title">
          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <div className="mb-10 flex items-end justify-between">
              <div>
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-widest text-gray-400">{c(cms, "homepage_featured_eyebrow", "Sélection")}</p>
                <h2 id="featured-title" className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  {c(cms, "homepage_featured_title", "Nos coups de cœur")}
                </h2>
              </div>
              <Link
                href={routes.shop()}
                className="hidden items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-[13px] font-medium text-gray-500 transition hover:border-gray-300 hover:text-gray-900 sm:inline-flex"
              >
                Voir tout <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
            <ProductCarousel products={featured} />
          </div>
        </section>
      )}

      {/* 5. Nouveautés */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6" aria-labelledby="latest-title">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-widest text-gray-400">{c(cms, "homepage_latest_eyebrow", "Fraîchement arrivés")}</p>
              <h2 id="latest-title" className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                {c(cms, "homepage_latest_title", "Nouveautés")}
              </h2>
            </div>
            <Link
              href={routes.shop()}
              className="hidden items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-[13px] font-medium text-gray-500 transition hover:border-gray-300 hover:text-gray-900 sm:inline-flex"
            >
              Voir tout <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
          <ProductCarousel products={latest.slice(0, 12)} />
        </section>
      )}

      {/* 6. Réassurance */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6" aria-labelledby="trust-title">
        <div className="mb-14 text-center">
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-widest text-gray-400">{c(cms, "homepage_trust_eyebrow", "Pourquoi nous ?")}</p>
          <h2 id="trust-title" className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {c(cms, "homepage_trust_title", "L'expérience qui fait la différence")}
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((item) => (
            <li key={item.title} className="group rounded-2xl border border-gray-100 bg-white p-6 transition-all duration-300 hover:border-gray-200 hover:shadow-lg hover:shadow-gray-100/50">
              <span className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.accent} transition-transform group-hover:scale-110`}>
                <item.icon size={20} aria-hidden />
              </span>
              <h3 className="mb-1 text-[15px] font-semibold text-gray-900">{item.title}</h3>
              <p className="text-[13px] leading-relaxed text-gray-500">{item.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. Bandeau de mots-clés */}
      <section className="overflow-hidden border-y border-gray-100 py-5" aria-hidden>
        <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap">
          {Array.from({ length: 4 }).flatMap((_, r) =>
            c(cms, "homepage_marquee_text", "Livraison rapide|Paiement sécurisé|Retours simples|Service client réactif|Produits sélectionnés")
              .split("|")
              .map((s) => s.trim())
              .filter(Boolean)
              .map((t, i) => (
                <span key={`${r}-${i}`} className="flex items-center gap-3 text-[13px] font-medium text-gray-400">
                  <span className="h-1 w-1 rounded-full bg-gray-300" />
                  {t}
                </span>
              ))
          )}
        </div>
      </section>

      {featured.length === 0 && latest.length === 0 && (
        <section className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
          <p className="text-lg text-gray-400">Aucun produit pour le moment.</p>
        </section>
      )}
    </div>
  );
}
