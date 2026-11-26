import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getApiKeys } from "@/lib/apikeys";
import { connectDB } from "@/lib/db";
import { markOrderPaid } from "@/lib/orders";
import { getStripe } from "@/lib/stripe";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

/**
 * Webhook Stripe : filet de sécurité si le client ferme son navigateur juste
 * après avoir payé. Événements à cocher dans Stripe : payment_intent.succeeded
 * et payment_intent.payment_failed, URL https://<domaine>/api/webhooks/stripe.
 */
export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature absente" }, { status: 400 });

  let event: Stripe.Event;
  try {
    const [stripe, keys] = await Promise.all([getStripe(), getApiKeys()]);
    if (!keys.stripeWebhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET non configuré");
    event = stripe.webhooks.constructEvent(body, signature, keys.stripeWebhookSecret);
  } catch (err) {
    console.error("[stripe] webhook rejeté :", err);
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  try {
    await connectDB();
    if (event.type === "payment_intent.succeeded") {
      await markOrderPaid(event.data.object);
    } else if (event.type === "payment_intent.payment_failed") {
      const pi = event.data.object;
      if (pi.metadata?.orderId) {
        await Order.updateOne(
          { _id: pi.metadata.orderId, paymentStatus: "pending" },
          {
            $set: { paymentStatus: "failed" },
            $push: { timeline: { action: "Paiement refusé", details: pi.last_payment_error?.message, date: new Date() } },
          }
        );
      }
    }
  } catch (err) {
    // 500 : Stripe rejouera l'événement plus tard.
    console.error("[stripe] traitement du webhook :", err);
    return NextResponse.json({ error: "Traitement impossible" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
