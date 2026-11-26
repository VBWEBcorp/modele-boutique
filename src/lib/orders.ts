import type Stripe from "stripe";
import Order, { type IOrder } from "@/models/Order";
import Product from "@/models/Product";
import Cart from "@/models/Cart";
import { nextSequence } from "@/models/Counter";
import { connectDB } from "./db";
import { sendEmail } from "./email";
import { adminOrderEmail, orderConfirmationEmail } from "./emails";
import { getNotificationEmail } from "./notify";
import { countPromoUse } from "./promo";
import { getSettings } from "./settings";
import { getStripe } from "./stripe";

/** « CMD-2610-0042 » : année, mois, puis compteur atomique (jamais de doublon). */
export async function generateOrderNumber(date = new Date()): Promise<string> {
  const seq = await nextSequence("order");
  const yymm = `${String(date.getFullYear()).slice(-2)}${String(date.getMonth() + 1).padStart(2, "0")}`;
  return `CMD-${yymm}-${String(seq).padStart(4, "0")}`;
}

/** Décompte le stock d'une commande : produit, et option de variante choisie. */
async function decrementStock(order: IOrder) {
  for (const item of order.items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } });
    for (const sel of item.selections || []) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { "variants.$[v].options.$[o].stock": -item.quantity } },
        { arrayFilters: [{ "v.name": sel.name }, { "o.value": sel.value }] }
      );
    }
  }
}

export type PaymentCheck =
  | { ok: true }
  | { ok: false; reason: string };

/** Le paiement Stripe correspond-il vraiment à cette commande ? */
export function checkPaymentMatchesOrder(pi: Pick<Stripe.PaymentIntent, "id" | "status" | "amount_received" | "currency" | "metadata">, order: Pick<IOrder, "total" | "paymentId"> & { _id: unknown }): PaymentCheck {
  if (pi.status !== "succeeded") return { ok: false, reason: `paiement ${pi.status}` };
  if (pi.metadata?.orderId !== String(order._id)) return { ok: false, reason: "paiement d'une autre commande" };
  if (pi.currency !== "eur") return { ok: false, reason: `devise ${pi.currency}` };
  if (pi.amount_received !== order.total) {
    return { ok: false, reason: `montant encaissé ${pi.amount_received} au lieu de ${order.total}` };
  }
  return { ok: true };
}

/**
 * Passe une commande en « payée » et déclenche tout ce qui en découle : stock,
 * code promo, panier vidé, e-mails. IDEMPOTENT ET ATOMIQUE : le passage à
 * « payée » est un seul findOneAndUpdate conditionnel. Si le webhook Stripe et
 * la page de confirmation arrivent en même temps, un seul des deux gagne et les
 * effets ne se produisent qu'une fois.
 *
 * Renvoie la commande si c'est cet appel qui l'a validée, sinon null.
 */
export async function markOrderPaid(pi: Stripe.PaymentIntent): Promise<IOrder | null> {
  await connectDB();
  const orderId = pi.metadata?.orderId;
  if (!orderId) return null;

  const current = await Order.findById(orderId);
  if (!current || current.paymentStatus === "paid") return null;

  const check = checkPaymentMatchesOrder(pi, current);
  if (!check.ok) {
    console.error(`[orders] paiement ${pi.id} refusé pour ${current.orderNumber} : ${check.reason}`);
    await Order.updateOne(
      { _id: orderId },
      { $push: { timeline: { action: "Paiement non rapproché", details: check.reason, date: new Date() } } }
    );
    return null;
  }

  const order = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: "paid" } },
    {
      $set: { paymentStatus: "paid", fulfillmentStatus: "processing", paidAt: new Date(), paymentId: pi.id },
      $push: { timeline: { action: "Paiement reçu", details: `Stripe ${pi.id}`, date: new Date() } },
    },
    { new: true }
  );
  if (!order) return null; // un autre appel vient de la valider

  await decrementStock(order);
  await countPromoUse(order.promoCode);
  await Cart.deleteMany({ pendingOrder: order._id });

  // E-mails : best-effort, une commande encaissée ne doit jamais échouer pour ça.
  try {
    const settings = await getSettings();
    const confirmation = orderConfirmationEmail(order, settings.name);
    await sendEmail({ to: order.email, ...confirmation, kind: "confirmation-commande", reference: order.orderNumber });
    const to = await getNotificationEmail();
    if (to) {
      const notif = adminOrderEmail(order, settings.name);
      await sendEmail({ to, ...notif, replyTo: order.email, kind: "notification-commande", reference: order.orderNumber });
    }
  } catch (err) {
    console.error("[orders] e-mails de commande :", err);
  }

  return order;
}

/**
 * Rapproche une commande en attente de son paiement Stripe, sans attendre le
 * webhook. Appelé par la page de confirmation : si le webhook n'est pas (encore)
 * configuré, la commande est quand même validée dès le retour du client.
 */
export async function syncOrderPayment(order: Pick<IOrder, "paymentId" | "paymentStatus">): Promise<void> {
  if (order.paymentStatus === "paid" || !order.paymentId) return;
  try {
    const stripe = await getStripe();
    const pi = await stripe.paymentIntents.retrieve(order.paymentId);
    if (pi.status === "succeeded") await markOrderPaid(pi);
  } catch (err) {
    console.error("[orders] rapprochement Stripe impossible :", err);
  }
}
