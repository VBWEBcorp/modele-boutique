import PromoCode, { type IPromoCode } from "@/models/PromoCode";
import { promoDiscount } from "./pricing";
import { formatPrice } from "./utils";

export type PromoResult =
  | { ok: true; promo: IPromoCode; discount: number; freeShipping: boolean; label: string }
  | { ok: false; error: string };

export interface PromoLine {
  productId: string;
  categoryId?: string;
  lineTotal: number;
}

/** Libellé court d'une remise (« -10 % », « -5,00 € », « livraison offerte »). */
export function promoLabel(promo: Pick<IPromoCode, "type" | "value">): string {
  if (promo.type === "percentage") return `-${promo.value} %`;
  if (promo.type === "fixed") return `-${formatPrice(promo.value)}`;
  if (promo.type === "free_shipping") return "livraison offerte";
  return "offre spéciale";
}

/**
 * Valide un code et calcule la remise, pour le panier ET pour la commande :
 * une seule règle, donc jamais deux montants différents.
 * Si le code est limité à certains produits ou catégories, la remise ne porte
 * que sur ces lignes-là.
 */
export async function resolvePromo(code: string, lines: PromoLine[], customerEmail?: string): Promise<PromoResult> {
  const clean = code.trim().toUpperCase();
  if (!clean) return { ok: false, error: "Saisissez un code promo" };

  const now = new Date();
  const promo = await PromoCode.findOne({ code: clean, isActive: true, validFrom: { $lte: now }, validUntil: { $gte: now } });
  if (!promo) return { ok: false, error: "Ce code n'est pas valide ou a expiré" };
  if (promo.maxUses && promo.currentUses >= promo.maxUses) {
    return { ok: false, error: "Ce code a atteint son nombre maximum d'utilisations" };
  }
  if (promo.perCustomerLimit && customerEmail) {
    const { default: Order } = await import("@/models/Order");
    const used = await Order.countDocuments({ email: customerEmail.toLowerCase(), promoCode: promo._id, paymentStatus: "paid" });
    if (used >= promo.perCustomerLimit) return { ok: false, error: "Vous avez déjà utilisé ce code" };
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  if (promo.minOrderAmount && subtotal < promo.minOrderAmount) {
    return { ok: false, error: `Ce code s'applique dès ${formatPrice(promo.minOrderAmount)} d'achat` };
  }

  const products = (promo.applicableProducts || []).map(String);
  const categories = (promo.applicableCategories || []).map(String);
  const restricted = products.length > 0 || categories.length > 0;
  const eligible = restricted
    ? lines
        .filter((l) => products.includes(l.productId) || (l.categoryId && categories.includes(l.categoryId)))
        .reduce((s, l) => s + l.lineTotal, 0)
    : subtotal;
  if (restricted && eligible === 0) return { ok: false, error: "Ce code ne concerne aucun article de votre panier" };

  return {
    ok: true,
    promo,
    discount: promoDiscount(promo, eligible),
    freeShipping: promo.type === "free_shipping",
    label: promoLabel(promo),
  };
}

/** Compte une utilisation, une fois le paiement confirmé. */
export async function countPromoUse(promoId: unknown): Promise<void> {
  if (promoId) await PromoCode.updateOne({ _id: promoId }, { $inc: { currentUses: 1 } });
}
