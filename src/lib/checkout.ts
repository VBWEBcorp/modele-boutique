import Product from "@/models/Product";
import type { ICart } from "@/models/Cart";
import { toView, type CartLine } from "./cart";
import { computeTotals, shippingCost, type ShippingMethod } from "./pricing";
import { resolvePromo, type PromoResult } from "./promo";
import { getSettings, type ShopSettings } from "./settings";

/**
 * Devis d'une commande : lignes, remise, port, TVA, total. Calculé ici, côté
 * serveur, à partir du panier en base. La page de paiement l'affiche, l'API de
 * commande le grave dans la commande et dans le paiement Stripe : c'est le
 * même calcul, au centime près.
 */
export interface Quote {
  lines: CartLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  taxLabel: string;
  pricesIncludeTax: boolean;
  shippingMethod: ShippingMethod;
  shippingOptions: { home: { enabled: boolean; cost: number }; pickup: { enabled: boolean; cost: number } };
  promo?: { code: string; label: string; freeShipping: boolean; id: string };
  promoError?: string;
  /** Problèmes bloquants (stock insuffisant...). Vide = on peut payer. */
  issues: string[];
}

export async function buildQuote(
  cart: ICart | null,
  input: { shippingMethod?: ShippingMethod; promoCode?: string; email?: string },
  settingsArg?: ShopSettings
): Promise<Quote> {
  const settings = settingsArg ?? (await getSettings());
  const view = await toView(cart);

  const issues: string[] = [];
  for (const l of view.items) {
    if (l.available <= 0) issues.push(`« ${l.name} » n'est plus en stock.`);
    else if (l.quantity > l.available) issues.push(`Il ne reste que ${l.available} « ${l.name} ».`);
  }
  if (view.items.length === 0) issues.push("Votre panier est vide.");

  let promo: PromoResult | null = null;
  if (input.promoCode?.trim() && view.items.length) {
    const cats = await Product.find({ _id: { $in: view.items.map((l) => l.productId) } }).select("category").lean();
    const catOf = new Map(cats.map((p) => [String(p._id), String(p.category)]));
    promo = await resolvePromo(
      input.promoCode,
      view.items.map((l) => ({ productId: l.productId, categoryId: catOf.get(l.productId), lineTotal: l.lineTotal })),
      input.email
    );
  }

  const discount = promo?.ok ? promo.discount : 0;
  const freeShippingPromo = Boolean(promo?.ok && promo.freeShipping);
  const merchandise = view.subtotal - discount;
  const rules = settings.shipping;

  const homeEnabled = rules.homeEnabled || !rules.pickupEnabled;
  const method: ShippingMethod =
    input.shippingMethod === "pickup" && rules.pickupEnabled ? "pickup" : homeEnabled ? "home" : "pickup";
  const options = {
    home: { enabled: homeEnabled, cost: shippingCost(rules, "home", merchandise, freeShippingPromo) },
    pickup: { enabled: rules.pickupEnabled, cost: shippingCost(rules, "pickup", merchandise, freeShippingPromo) },
  };

  const totals = computeTotals({
    subtotal: view.subtotal,
    discount,
    shipping: options[method].cost,
    tax: settings.tax,
  });

  return {
    lines: view.items,
    ...totals,
    taxLabel: settings.tax.label,
    pricesIncludeTax: settings.tax.pricesIncludeTax,
    shippingMethod: method,
    shippingOptions: options,
    ...(promo?.ok
      ? { promo: { code: promo.promo.code, label: promo.label, freeShipping: promo.freeShipping, id: String(promo.promo._id) } }
      : {}),
    ...(promo && !promo.ok ? { promoError: promo.error } : {}),
    issues,
  };
}
