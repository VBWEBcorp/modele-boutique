import { cache } from "react";
import mongoose from "mongoose";
import { connectDB } from "./db";
import Product, { type IProduct } from "@/models/Product";
import Category, { type ICategory } from "@/models/Category";
import Review from "@/models/Review";
import { priceRange, totalStock } from "./pricing";

/**
 * Lecture du catalogue pour les pages publiques (composants serveur).
 * Les pages lisent la base directement : pas d'aller-retour par l'API, et
 * Google reçoit un HTML complet.
 */

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  price: number;
  /** Prix « à partir de » quand les variantes font varier le prix. */
  priceFrom: boolean;
  compareAtPrice?: number;
  image?: { url: string; alt: string };
  hoverImage?: { url: string; alt: string };
  category?: { name: string; slug: string };
  inStock: boolean;
  lowStock: boolean;
  isNew: boolean;
}

export interface CategoryData {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  seo?: { metaTitle?: string; metaDescription?: string };
  updatedAt?: Date;
}

type LeanProduct = IProduct & { _id: mongoose.Types.ObjectId };
type LeanCategory = ICategory & { _id: mongoose.Types.ObjectId };

const NEW_FOR_DAYS = 21;
const LOW_STOCK = 5;
const CARD_FIELDS = "name slug price compareAtPrice images category stock variants createdAt";

export function toCard(p: LeanProduct, categories?: Map<string, CategoryData>): ProductCardData {
  const images = [...(p.images || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const stock = totalStock(p);
  const range = priceRange(p);
  const cat = categories?.get(String(p.category));
  return {
    id: String(p._id),
    name: p.name,
    slug: p.slug,
    price: range.min,
    priceFrom: range.max > range.min,
    compareAtPrice: p.compareAtPrice && p.compareAtPrice > range.min ? p.compareAtPrice : undefined,
    image: images[0] ? { url: images[0].url, alt: images[0].alt || p.name } : undefined,
    hoverImage: images[1] ? { url: images[1].url, alt: images[1].alt || p.name } : undefined,
    category: cat ? { name: cat.name, slug: cat.slug } : undefined,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= LOW_STOCK,
    isNew: Date.now() - new Date(p.createdAt).getTime() < NEW_FOR_DAYS * 24 * 3600 * 1000,
  };
}

function toCategory(c: LeanCategory): CategoryData {
  return {
    id: String(c._id),
    name: c.name,
    slug: c.slug,
    description: c.description || undefined,
    image: c.image || undefined,
    seo: c.seo,
    updatedAt: c.updatedAt,
  };
}

/** Catégories actives, dans l'ordre choisi dans l'admin. Une lecture par requête. */
export const getCategories = cache(async (): Promise<CategoryData[]> => {
  try {
    await connectDB();
    const list = await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean<LeanCategory[]>();
    return list.map(toCategory);
  } catch (err) {
    console.error("[catalog] catégories illisibles :", err);
    return [];
  }
});

async function categoryMap() {
  return new Map((await getCategories()).map((c) => [c.id, c]));
}

export const getCategoryBySlug = cache(async (slug: string) => {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
});

export { SORTS, type SortKey } from "./catalog-sorts";
import type { SortKey } from "./catalog-sorts";

const SORT_SPEC: Record<SortKey, Record<string, 1 | -1>> = {
  nouveautes: { isFeatured: -1, createdAt: -1 },
  "prix-croissant": { price: 1, _id: 1 },
  "prix-decroissant": { price: -1, _id: 1 },
  nom: { name: 1 },
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function listProductsRaw(opts: {
  categoryId?: string;
  q?: string;
  sort?: SortKey;
  page?: number;
  perPage?: number;
  inStockOnly?: boolean;
}): Promise<{ products: ProductCardData[]; total: number; page: number; pages: number }> {
  await connectDB();
  const perPage = opts.perPage ?? 24;
  const filter: Record<string, unknown> = { isActive: true };
  if (opts.categoryId) filter.category = opts.categoryId;
  if (opts.q?.trim()) {
    // Recherche par mots, insensible aux accents grâce au repli NFD côté
    // saisie : « bonnet merinos » trouve « Bonnet côtelé en mérinos ».
    const words = opts.q
      .trim()
      .slice(0, 80)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 6);
    const accentInsensitive = (w: string) =>
      escapeRegex(w)
        .replace(/a/gi, "[aàâä]")
        .replace(/e/gi, "[eéèêë]")
        .replace(/i/gi, "[iîï]")
        .replace(/o/gi, "[oôö]")
        .replace(/u/gi, "[uùûü]")
        .replace(/c/gi, "[cç]");
    filter.$and = words.map((w) => {
      const re = new RegExp(accentInsensitive(w), "i");
      return { $or: [{ name: re }, { tags: re }, { shortDescription: re }] };
    });
  }
  if (opts.inStockOnly) {
    filter.$or = [{ stock: { $gt: 0 } }, { "variants.options.stock": { $gt: 0 } }];
  }

  const total = await Product.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);

  const [docs, cats] = await Promise.all([
    Product.find(filter)
      .select(CARD_FIELDS)
      .sort(SORT_SPEC[opts.sort ?? "nouveautes"])
      .skip((page - 1) * perPage)
      .limit(perPage)
      .lean<LeanProduct[]>(),
    categoryMap(),
  ]);

  return { products: docs.map((d) => toCard(d, cats)), total, page, pages };
}

async function featuredProductsRaw(limit = 8): Promise<ProductCardData[]> {
  await connectDB();
  const [docs, cats] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true }).select(CARD_FIELDS).sort({ createdAt: -1 }).limit(limit).lean<LeanProduct[]>(),
    categoryMap(),
  ]);
  return docs.map((d) => toCard(d, cats));
}

async function latestProductsRaw(limit = 8): Promise<ProductCardData[]> {
  await connectDB();
  const [docs, cats] = await Promise.all([
    Product.find({ isActive: true }).select(CARD_FIELDS).sort({ createdAt: -1 }).limit(limit).lean<LeanProduct[]>(),
    categoryMap(),
  ]);
  return docs.map((d) => toCard(d, cats));
}

const getProductBySlugRaw = cache(async (slug: string) => {
  await connectDB();
  return Product.findOne({ slug, isActive: true }).lean<LeanProduct>();
});

/** Produits de la même catégorie : maillage interne et vente additionnelle. */
async function relatedProductsRaw(product: LeanProduct, limit = 4): Promise<ProductCardData[]> {
  await connectDB();
  const [docs, cats] = await Promise.all([
    Product.find({ isActive: true, category: product.category, _id: { $ne: product._id } })
      .select(CARD_FIELDS)
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit)
      .lean<LeanProduct[]>(),
    categoryMap(),
  ]);
  return docs.map((d) => toCard(d, cats));
}

export interface ReviewSummary {
  average: number;
  count: number;
  reviews: { id: string; author: string; rating: number; title: string; comment: string; date: string; verified: boolean }[];
}

/** Avis approuvés, rendus dans le HTML (lisibles par Google) et repris dans le JSON-LD. */
async function reviewSummaryRaw(productId: string, limit = 6): Promise<ReviewSummary> {
  await connectDB();
  const pid = new mongoose.Types.ObjectId(productId);
  const [agg, latest] = await Promise.all([
    Review.aggregate<{ avg: number; count: number }>([
      { $match: { product: pid, isApproved: true } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Review.find({ product: pid, isApproved: true })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("user", "name")
      .lean(),
  ]);
  return {
    average: agg[0]?.avg ?? 0,
    count: agg[0]?.count ?? 0,
    reviews: latest.map((r) => {
      const fullName = (r.user as unknown as { name?: string } | null)?.name || "Client";
      // Prénom + initiale : on ne publie pas le nom complet d'un client.
      const [first, last] = fullName.split(" ");
      return {
        id: String(r._id),
        author: last ? `${first} ${last[0]}.` : first,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        date: new Date(r.createdAt).toISOString().slice(0, 10),
        verified: r.isVerified,
      };
    }),
  };
}

// ── Lecture tolérante ────────────────────────────────────────────────────
// Base injoignable (ou pas encore configurée) : la boutique s'affiche quand
// même, catalogue vide, au lieu d'une page d'erreur. L'incident est journalisé.
async function safe<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[catalog] ${label} indisponible :`, err);
    return fallback;
  }
}

export const listProducts = (opts: Parameters<typeof listProductsRaw>[0]) =>
  safe("catalogue", () => listProductsRaw(opts), { products: [], total: 0, page: 1, pages: 1 });
export const featuredProducts = (limit?: number) => safe("sélection", () => featuredProductsRaw(limit), [] as ProductCardData[]);
export const latestProducts = (limit?: number) => safe("nouveautés", () => latestProductsRaw(limit), [] as ProductCardData[]);
export const getProductBySlug = (slug: string) => safe("fiche produit", () => getProductBySlugRaw(slug), null);
export const relatedProducts = (product: LeanProduct, limit?: number) =>
  safe("produits liés", () => relatedProductsRaw(product, limit), [] as ProductCardData[]);
export const reviewSummary = (productId: string, limit?: number) =>
  safe("avis", () => reviewSummaryRaw(productId, limit), { average: 0, count: 0, reviews: [] } as ReviewSummary);
