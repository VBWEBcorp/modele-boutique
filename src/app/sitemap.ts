import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { connectDB } from "@/lib/db";
import { absoluteUrl, LEGAL_SLUGS, routes } from "@/lib/routes";
import BlogPost from "@/models/BlogPost";
import Product from "@/models/Product";

// Recalculé à chaque appel : un produit ou un article publié (ou retiré) entre
// et sort du sitemap sans attendre un nouveau déploiement.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl(routes.shop()), changeFrequency: "daily", priority: 0.9 },
    ...(siteConfig.features.blog ? [{ url: absoluteUrl(routes.blog()), changeFrequency: "weekly" as const, priority: 0.6 }] : []),
    { url: absoluteUrl(routes.about()), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl(routes.contact()), changeFrequency: "yearly", priority: 0.4 },
    { url: absoluteUrl(routes.track()), changeFrequency: "yearly", priority: 0.2 },
    ...LEGAL_SLUGS.map((slug) => ({ url: absoluteUrl(routes.legal(slug)), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];

  try {
    await connectDB();
    const now = new Date();
    const [products, categories, posts] = await Promise.all([
      Product.find({ isActive: true }).select("slug updatedAt images").lean(),
      getCategories(),
      siteConfig.features.blog
        ? BlogPost.find({ isPublished: true, publishedAt: { $lte: now } }).select("slug updatedAt coverImage").lean()
        : Promise.resolve([]),
    ]);

    return [
      ...staticPages,
      ...categories.map((c) => ({
        url: absoluteUrl(routes.category(c.slug)),
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...products.map((p) => ({
        url: absoluteUrl(routes.product(p.slug)),
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
        images: (p.images || []).slice(0, 5).map((i) => absoluteUrl(i.url)),
      })),
      ...posts.map((p) => ({
        url: absoluteUrl(routes.post(p.slug)),
        lastModified: p.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.5,
        ...(p.coverImage ? { images: [absoluteUrl(p.coverImage)] } : {}),
      })),
    ];
  } catch (err) {
    console.error("[sitemap] base injoignable, pages fixes seulement :", err);
    return staticPages;
  }
}
