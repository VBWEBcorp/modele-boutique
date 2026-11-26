import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findCart } from "@/lib/cart";
import { buildQuote } from "@/lib/checkout";

export const dynamic = "force-dynamic";

const schema = z.object({
  shippingMethod: z.enum(["home", "pickup"]).default("home"),
  promoCode: z.string().max(40).optional(),
  email: z.string().email().optional().or(z.literal("")),
});

// POST /api/checkout/quote : totaux à jour (mode de livraison, code promo)
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    const quote = await buildQuote(await findCart(), {
      shippingMethod: parsed.data.shippingMethod,
      promoCode: parsed.data.promoCode,
      email: parsed.data.email || undefined,
    });
    // L'identifiant interne du code promo n'a rien à faire dans le navigateur.
    if (quote.promo) quote.promo = { ...quote.promo, id: "" };
    return NextResponse.json(quote);
  } catch (error) {
    console.error("POST /api/checkout/quote :", error);
    return NextResponse.json({ error: "Calcul impossible pour le moment" }, { status: 500 });
  }
}
