import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { findCart } from "@/lib/cart";
import { buildQuote } from "@/lib/checkout";
import { connectDB } from "@/lib/db";
import { generateOrderNumber } from "@/lib/orders";
import { siteConfig } from "@/config/site";
import { getSettings } from "@/lib/settings";
import { assertStripeLiveInProduction, getStripe } from "@/lib/stripe";
import Order from "@/models/Order";
import User from "@/models/User";

export const dynamic = "force-dynamic";

const address = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom complet").max(120),
  street: z.string().trim().min(3, "Indiquez votre adresse").max(200),
  city: z.string().trim().min(1, "Indiquez la ville").max(100),
  zip: z.string().trim().regex(/^[0-9A-Za-z -]{3,10}$/, "Code postal invalide"),
  country: z.string().trim().length(2).default("FR"),
  phone: z.string().trim().max(30).optional(),
});

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide"),
  shippingAddress: address,
  billingAddress: address.optional(),
  shippingMethod: z.enum(["home", "pickup"]).default("home"),
  pickupPoint: z
    .object({
      id: z.string().min(1),
      name: z.string().min(1),
      street: z.string().min(1),
      city: z.string().min(1),
      zip: z.string().min(1),
      country: z.string().min(2).default("FR"),
      carrier: z.literal("mondialrelay"),
    })
    .optional(),
  promoCode: z.string().max(40).optional(),
  notes: z.string().max(1000).optional(),
  createAccount: z.boolean().default(false),
  password: z.string().min(8, "Le mot de passe doit faire au moins 8 caractères").max(200).optional(),
  marketingConsent: z.boolean().default(false),
});

/**
 * POST /api/checkout : crée (ou met à jour) la commande en attente et son
 * paiement Stripe, puis renvoie le client_secret au navigateur.
 *
 * Aucun compte n'est exigé : la commande porte l'e-mail du client. Un compte
 * n'est créé que si le client le demande, avec le mot de passe qu'il choisit.
 * Le montant vient TOUJOURS du devis serveur, jamais du navigateur.
 */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Formulaire incomplet" }, { status: 400 });
  }
  const input = parsed.data;

  try {
    await connectDB();
    const [session, settings, cart] = await Promise.all([auth(), getSettings(), findCart()]);

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: "Votre panier est vide" }, { status: 400 });
    }
    if (input.shippingMethod === "pickup" && !input.pickupPoint) {
      return NextResponse.json({ error: "Choisissez un point relais" }, { status: 400 });
    }

    const quote = await buildQuote(cart, { shippingMethod: input.shippingMethod, promoCode: input.promoCode, email: input.email }, settings);
    if (quote.issues.length) return NextResponse.json({ error: quote.issues.join(" "), quote }, { status: 409 });
    if (input.promoCode && quote.promoError) return NextResponse.json({ error: quote.promoError }, { status: 400 });

    const modeError = await assertStripeLiveInProduction();
    if (modeError) return NextResponse.json({ error: modeError }, { status: 503 });

    // Compte client : celui de la session, sinon celui de l'e-mail, sinon
    // création si demandée. On ne touche JAMAIS au mot de passe d'un compte
    // existant : sinon n'importe qui pourrait le changer en commandant.
    let userId: string | undefined = session?.user?.id;
    if (!userId) {
      const existing = await User.findOne({ email: input.email }).select("_id").lean();
      if (existing) userId = String(existing._id);
      else if (input.createAccount && siteConfig.features.accountOnCheckout) {
        if (!input.password) return NextResponse.json({ error: "Choisissez un mot de passe" }, { status: 400 });
        const user = await User.create({
          email: input.email,
          name: input.shippingAddress.name,
          passwordHash: input.password, // haché par le hook pre-save
          phone: input.shippingAddress.phone,
          role: "customer",
        });
        userId = String(user._id);
      }
    }

    const items = quote.lines.map((l) => ({
        product: l.productId,
        name: l.name,
        slug: l.slug,
        image: l.image,
        variant: l.variant,
        selections: l.selections,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
      }));

    const fields: Record<string, unknown> = {
      email: input.email,
      user: userId,
      items,
      subtotal: quote.subtotal,
      shippingCost: quote.shipping,
      discount: quote.discount,
      tax: quote.tax,
      total: quote.total,
      promoCode: quote.promo?.id || undefined,
      promoCodeLabel: quote.promo ? `${quote.promo.code} ${quote.promo.label}` : undefined,
      shippingAddress: { ...input.shippingAddress, country: input.shippingAddress.country || "FR" },
      billingAddress: input.billingAddress ?? input.shippingAddress,
      shippingMethod: quote.shippingMethod,
      pickupPoint: quote.shippingMethod === "pickup" ? input.pickupPoint : undefined,
      notes: input.notes,
      marketingConsent: input.marketingConsent,
    };

    const stripe = await getStripe();

    // Le client revient sur la page de paiement : on met à jour la commande en
    // attente et son paiement au lieu d'en créer de nouveaux.
    let order = cart.pendingOrder ? await Order.findOne({ _id: cart.pendingOrder, paymentStatus: { $in: ["pending", "failed"] } }) : null;
    if (order?.paymentId) {
      const pi = await stripe.paymentIntents.retrieve(order.paymentId).catch(() => null);
      if (!pi || !["requires_payment_method", "requires_confirmation", "requires_action"].includes(pi.status)) order = null;
    }

    if (order) {
      Object.assign(order, fields, { paymentStatus: "pending" });
      await order.save();
      const pi = await stripe.paymentIntents.update(order.paymentId!, {
        amount: quote.total,
        receipt_email: input.email,
        metadata: { orderId: String(order._id), orderNumber: order.orderNumber },
      });
      return NextResponse.json({ orderNumber: order.orderNumber, clientSecret: pi.client_secret, total: quote.total });
    }

    const orderNumber = await generateOrderNumber();
    order = await Order.create({
      ...fields,
      orderNumber,
      paymentMethod: "stripe",
      paymentStatus: "pending",
      fulfillmentStatus: "pending",
      timeline: [{ action: "Commande créée", date: new Date() }],
    });

    const pi = await stripe.paymentIntents.create(
      {
        amount: quote.total,
        currency: "eur",
        automatic_payment_methods: { enabled: true },
        receipt_email: input.email,
        description: `${settings.name} : commande ${orderNumber}`,
        metadata: { orderId: String(order._id), orderNumber },
      },
      { idempotencyKey: `order-${order._id}` }
    );

    order.paymentId = pi.id;
    await order.save();
    cart.pendingOrder = order._id as typeof cart.pendingOrder;
    cart.email = input.email;
    await cart.save();

    return NextResponse.json({ orderNumber, clientSecret: pi.client_secret, total: quote.total });
  } catch (error) {
    console.error("POST /api/checkout :", error);
    const message = error instanceof Error && /Stripe/.test(error.message) ? error.message : "Paiement indisponible pour le moment, réessayez.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
