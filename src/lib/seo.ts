import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { absoluteUrl, routes, siteUrl } from "./routes";
import type { ShopSettings } from "./settings";
import { stripHtml, truncate } from "./utils";

/**
 * Métadonnées et données structurées (schema.org) de toutes les pages.
 *
 * Règle d'or : chaque page passe par `pageMetadata`. Next fusionne `openGraph`
 * en surface, donc une page qui déclare son propre openGraph sans `images`
 * efface l'image de partage. Ici, l'image par défaut est toujours remise.
 */

export const DEFAULT_OG_IMAGE = { url: siteConfig.ogImage, width: 1200, height: 630 };

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number; alt?: string };
  /** Pages filtrées, recherche, panier, compte : hors index mais liens suivis. */
  noindex?: boolean;
  type?: "website" | "article";
  /** Titre complet, sans le suffixe « | Boutique » du gabarit. */
  absoluteTitle?: boolean;
}): Metadata {
  const description = truncate(stripHtml(input.description), 160);
  const image = input.image ?? { ...DEFAULT_OG_IMAGE, alt: input.title };
  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description,
    alternates: { canonical: input.path },
    robots: input.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: input.title,
      description,
      url: input.path,
      type: input.type ?? "website",
      locale: siteConfig.locale,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: input.title, description, images: [image.url] },
  };
}

// ── schema.org ───────────────────────────────────────────────────────────

type Thing = Record<string, unknown>;

export function organizationLd(s: ShopSettings): Thing {
  const sameAs = Object.values(s.social).filter(Boolean);
  return {
    "@type": "OnlineStore",
    "@id": `${siteUrl()}/#organization`,
    name: s.name,
    url: siteUrl(),
    description: s.description,
    logo: absoluteUrl(s.logo || "/icon.png"),
    image: absoluteUrl(siteConfig.ogImage),
    ...(s.contact.email ? { email: s.contact.email } : {}),
    ...(s.contact.phone ? { telephone: s.contact.phone } : {}),
    ...(s.contact.address
      ? { address: { "@type": "PostalAddress", streetAddress: s.contact.address, addressCountry: siteConfig.country } }
      : {}),
    ...(sameAs.length ? { sameAs } : {}),
    hasMerchantReturnPolicy: returnPolicyLd(s),
  };
}

export function websiteLd(s: ShopSettings): Thing {
  return {
    "@type": "WebSite",
    "@id": `${siteUrl()}/#website`,
    url: siteUrl(),
    name: s.name,
    inLanguage: siteConfig.lang,
    publisher: { "@id": `${siteUrl()}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteUrl()}/boutique?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Thing {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function returnPolicyLd(s: ShopSettings): Thing {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: siteConfig.country,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: s.returns.days,
    returnMethod: "https://schema.org/ReturnByMail",
    returnFees: s.returns.free ? "https://schema.org/FreeReturn" : "https://schema.org/ReturnShippingFees",
  };
}

export function shippingDetailsLd(s: ShopSettings, price: number): Thing {
  const free = s.shipping.homeFreeThreshold > 0 && price >= s.shipping.homeFreeThreshold;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: ((free ? 0 : s.shipping.homeRate) / 100).toFixed(2),
      currency: siteConfig.currency,
    },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: siteConfig.country },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: {
        "@type": "QuantitativeValue",
        minValue: s.shipping.handlingDays[0],
        maxValue: s.shipping.handlingDays[1],
        unitCode: "DAY",
      },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: s.shipping.transitDays[0],
        maxValue: s.shipping.transitDays[1],
        unitCode: "DAY",
      },
    },
  };
}

export interface ProductLdInput {
  name: string;
  slug: string;
  description: string;
  images: string[];
  sku?: string;
  gtin?: string;
  brand?: string;
  category?: string;
  price: number;
  priceMax?: number;
  inStock: boolean;
  rating?: { value: number; count: number };
  reviews?: { author: string; rating: number; body: string; date: string }[];
}

/** Fiche produit complète : Google en tire les extraits enrichis (prix, stock, avis, livraison, retours). */
export function productLd(p: ProductLdInput, s: ShopSettings): Thing {
  const url = absoluteUrl(routes.product(p.slug));
  // Les prix d'une offre doivent avoir une date de validité : un an glissant.
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const common = {
    priceCurrency: siteConfig.currency,
    availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    url,
    seller: { "@id": `${siteUrl()}/#organization` },
    shippingDetails: shippingDetailsLd(s, p.price),
    hasMerchantReturnPolicy: returnPolicyLd(s),
  };
  const offers =
    p.priceMax && p.priceMax > p.price
      ? { "@type": "AggregateOffer", lowPrice: (p.price / 100).toFixed(2), highPrice: (p.priceMax / 100).toFixed(2), ...common }
      : { "@type": "Offer", price: (p.price / 100).toFixed(2), priceValidUntil, ...common };

  return {
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    url,
    description: truncate(stripHtml(p.description), 5000),
    image: p.images.map(absoluteUrl),
    ...(p.sku ? { sku: p.sku } : {}),
    ...(p.gtin ? { gtin: p.gtin } : {}),
    brand: { "@type": "Brand", name: p.brand || s.name },
    ...(p.category ? { category: p.category } : {}),
    offers,
    ...(p.rating && p.rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: p.rating.value.toFixed(1),
            reviewCount: p.rating.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(p.reviews?.length
      ? {
          review: p.reviews.map((r) => ({
            "@type": "Review",
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            author: { "@type": "Person", name: r.author },
            datePublished: r.date,
            reviewBody: truncate(r.body, 500),
          })),
        }
      : {}),
  };
}

/** Liste de produits d'une page catégorie (aide Google à comprendre la page). */
export function itemListLd(products: { name: string; slug: string }[]): Thing {
  return {
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(routes.product(p.slug)),
      name: p.name,
    })),
  };
}

export function articleLd(post: {
  title: string;
  description: string;
  slug: string;
  image?: string;
  author?: string;
  publishedAt?: Date | string;
  updatedAt?: Date | string;
}, s: ShopSettings): Thing {
  const url = absoluteUrl(routes.post(post.slug));
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: truncate(post.title, 110),
    description: truncate(stripHtml(post.description), 300),
    url,
    mainEntityOfPage: url,
    ...(post.image ? { image: [absoluteUrl(post.image)] } : {}),
    author: post.author ? { "@type": "Person", name: post.author } : { "@id": `${siteUrl()}/#organization` },
    publisher: { "@id": `${siteUrl()}/#organization`, name: s.name, logo: absoluteUrl(s.logo || "/icon.png") },
    ...(post.publishedAt ? { datePublished: new Date(post.publishedAt).toISOString() } : {}),
    ...(post.updatedAt ? { dateModified: new Date(post.updatedAt).toISOString() } : {}),
    inLanguage: siteConfig.lang,
  };
}

export function faqLd(faqs: { question: string; answer: string }[]): Thing {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** Assemble plusieurs entités dans un seul bloc JSON-LD. */
export function graph(...things: (Thing | null | undefined | false)[]): Thing {
  return { "@context": "https://schema.org", "@graph": things.filter(Boolean) };
}
