/**
 * Calculs de prix : fonctions pures, sans base ni réseau, testées dans
 * src/lib/__tests__/pricing.test.ts.
 *
 * Le panier, la page de paiement, l'API de commande et les e-mails passent
 * TOUS par ici. Un seul calcul, donc jamais deux montants différents entre ce
 * que le client voit et ce que Stripe encaisse. Tout est en centimes.
 */

export interface VariantOptionLike {
  value: string;
  priceModifier?: number;
  stock?: number;
  sku?: string;
}

export interface VariantLike {
  name: string;
  options: VariantOptionLike[];
}

export interface ProductLike {
  price: number;
  stock: number;
  sku?: string;
  variants?: VariantLike[];
}

export interface Selection {
  name: string;
  value: string;
}

/** Clé stable d'un jeu de choix, indépendante de l'ordre des dimensions. */
export function variantKey(selections: Selection[]): string {
  return [...selections]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((s) => `${s.name}=${s.value}`)
    .join("|");
}

/** « Taille : M · Couleur : Noir » */
export function variantLabel(selections: Selection[]): string {
  return selections.map((s) => `${s.name} : ${s.value}`).join(" · ");
}

export type ResolvedVariant =
  | { ok: true; selections: Selection[]; unitPrice: number; available: number; sku?: string }
  | { ok: false; error: string };

/**
 * Valide les choix du client contre la fiche produit et en déduit le prix
 * unitaire et le stock disponible.
 *
 * - chaque dimension de variante doit recevoir une option existante ;
 * - le prix est le prix de base plus les suppléments des options choisies ;
 * - le stock disponible est le plus petit stock parmi les options choisies
 *   (et celui du produit s'il n'a pas de variante).
 */
export function resolveVariant(product: ProductLike, raw: Selection[] = []): ResolvedVariant {
  const variants = (product.variants || []).filter((v) => v.options?.length);

  if (variants.length === 0) {
    return { ok: true, selections: [], unitPrice: product.price, available: product.stock, sku: product.sku };
  }

  const selections: Selection[] = [];
  let unitPrice = product.price;
  let available = Number.POSITIVE_INFINITY;
  const skus: string[] = [];

  for (const variant of variants) {
    const choice = raw.find((s) => s.name === variant.name);
    if (!choice) return { ok: false, error: `Choisissez : ${variant.name.toLowerCase()}` };
    const option = variant.options.find((o) => o.value === choice.value);
    if (!option) return { ok: false, error: `Option indisponible : ${variant.name} ${choice.value}` };
    selections.push({ name: variant.name, value: option.value });
    unitPrice += option.priceModifier || 0;
    available = Math.min(available, option.stock ?? 0);
    if (option.sku) skus.push(option.sku);
  }

  return {
    ok: true,
    selections,
    unitPrice: Math.max(0, unitPrice),
    available: Number.isFinite(available) ? available : 0,
    sku: skus.join("-") || product.sku,
  };
}

/** Stock total vendable d'un produit (toutes options confondues). */
export function totalStock(product: ProductLike): number {
  const variants = (product.variants || []).filter((v) => v.options?.length);
  if (variants.length === 0) return product.stock;
  // Avec plusieurs dimensions, la première fait foi : c'est celle qui porte le stock.
  return variants[0].options.reduce((sum, o) => sum + Math.max(0, o.stock ?? 0), 0);
}

/** Fourchette de prix d'un produit à variantes (fiche, données structurées). */
export function priceRange(product: ProductLike): { min: number; max: number } {
  const variants = (product.variants || []).filter((v) => v.options?.length);
  let min = product.price;
  let max = product.price;
  for (const v of variants) {
    const mods = v.options.map((o) => o.priceModifier || 0);
    min += Math.min(...mods);
    max += Math.max(...mods);
  }
  return { min: Math.max(0, min), max: Math.max(0, max) };
}

export const MAX_QUANTITY = 99;

export function clampQuantity(q: unknown): number {
  const n = Math.floor(Number(q));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_QUANTITY);
}

// ── Livraison, remise, TVA ──────────────────────────────────────────────

export type ShippingMethod = "home" | "pickup";

export interface ShippingRules {
  homeRate: number;
  homeFreeThreshold: number; // 0 = jamais offerte
  pickupRate: number;
  pickupFreeThreshold: number;
}

export function shippingCost(
  rules: ShippingRules,
  method: ShippingMethod,
  /** Montant de marchandise après remise. */
  merchandise: number,
  freeShippingPromo = false
): number {
  if (freeShippingPromo) return 0;
  const rate = method === "pickup" ? rules.pickupRate : rules.homeRate;
  const threshold = method === "pickup" ? rules.pickupFreeThreshold : rules.homeFreeThreshold;
  if (threshold > 0 && merchandise >= threshold) return 0;
  return rate;
}

/** Ce qu'il manque pour la livraison offerte (barre de progression du panier). */
export function remainingForFreeShipping(threshold: number, merchandise: number): number {
  if (threshold <= 0) return 0;
  return Math.max(0, threshold - merchandise);
}

export interface PromoLike {
  type: "percentage" | "fixed" | "free_shipping" | "buy_x_get_y";
  value: number;
}

/** Remise en centimes. Jamais négative, jamais plus que le sous-total. */
export function promoDiscount(promo: PromoLike, subtotal: number): number {
  let discount = 0;
  if (promo.type === "percentage") discount = Math.round(subtotal * (Math.min(promo.value, 100) / 100));
  else if (promo.type === "fixed") discount = promo.value;
  return Math.max(0, Math.min(discount, subtotal));
}

export interface TaxRules {
  rate: number; // en %, ex. 20
  pricesIncludeTax: boolean;
}

export interface Totals {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
}

/**
 * Totaux d'une commande.
 * Prix TTC (cas courant en B2C) : la TVA est extraite du total, qui ne bouge pas.
 * Prix HT : la TVA s'ajoute.
 */
export function computeTotals(input: {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: TaxRules;
}): Totals {
  const discount = Math.max(0, Math.min(input.discount, input.subtotal));
  const base = input.subtotal - discount + input.shipping;
  const rate = Math.max(0, input.tax.rate) / 100;
  if (input.tax.pricesIncludeTax) {
    const tax = Math.round(base - base / (1 + rate));
    return { subtotal: input.subtotal, discount, shipping: input.shipping, tax, total: base };
  }
  const tax = Math.round(base * rate);
  return { subtotal: input.subtotal, discount, shipping: input.shipping, tax, total: base + tax };
}
