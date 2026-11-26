import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addToCart, getCartView, updateCartLine, type CartMutation } from "@/lib/cart";

export const dynamic = "force-dynamic";

const selectionSchema = z.object({ name: z.string().max(80), value: z.string().max(120) });

const addSchema = z.object({
  productId: z.string().min(1),
  selections: z.array(selectionSchema).max(5).default([]),
  quantity: z.number().int().min(1).max(99).default(1),
});

const updateSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(0).max(99),
});

function reply(result: CartMutation) {
  if (result.ok) return NextResponse.json(result.cart);
  return NextResponse.json({ error: result.error, cart: result.cart }, { status: result.status });
}

async function parse<T>(req: NextRequest, schema: z.ZodType<T>): Promise<T | null> {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

// GET /api/cart : panier courant, prix recalculés
export async function GET() {
  try {
    return NextResponse.json(await getCartView());
  } catch (error) {
    console.error("GET /api/cart :", error);
    return NextResponse.json({ error: "Panier momentanément indisponible" }, { status: 500 });
  }
}

// POST /api/cart : ajout { productId, selections, quantity }
export async function POST(req: NextRequest) {
  const body = await parse(req, addSchema);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    return reply(await addToCart(body.productId, body.selections, body.quantity));
  } catch (error) {
    console.error("POST /api/cart :", error);
    return NextResponse.json({ error: "Ajout impossible pour le moment" }, { status: 500 });
  }
}

// PATCH /api/cart : quantité { itemId, quantity } (0 = retrait)
export async function PATCH(req: NextRequest) {
  const body = await parse(req, updateSchema);
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    return reply(await updateCartLine(body.itemId, body.quantity));
  } catch (error) {
    console.error("PATCH /api/cart :", error);
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });
  }
}

// DELETE /api/cart : retrait { itemId }
export async function DELETE(req: NextRequest) {
  const body = await parse(req, z.object({ itemId: z.string().min(1) }));
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  try {
    return reply(await updateCartLine(body.itemId, 0));
  } catch (error) {
    console.error("DELETE /api/cart :", error);
    return NextResponse.json({ error: "Retrait impossible" }, { status: 500 });
  }
}
