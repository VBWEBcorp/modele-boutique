import { cookies } from "next/headers";
import mongoose from "mongoose";
import { auth } from "./auth";
import { connectDB } from "./db";
import Cart, { type ICart, type ICartItem } from "@/models/Cart";
import Product, { type IProduct } from "@/models/Product";
import { getSettings } from "./settings";
import {
  clampQuantity,
  remainingForFreeShipping,
  resolveVariant,
  variantKey,
  variantLabel,
  type Selection,
} from "./pricing";

/**
 * Panier côté serveur. Les prix ne viennent JAMAIS du navigateur : ils sont
 * recalculés ici depuis la fiche produit à chaque lecture.
 */

export const CART_COOKIE = "cart_session";
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60;

export interface CartLine {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image?: string;
  variant?: string;
  selections: Selection[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  /** Stock disponible pour cette ligne (variante comprise). */
  available: number;
}

export interface CartView {
  items: CartLine[];
  count: number;
  subtotal: number;
  /** Seuil de livraison offerte à domicile (0 = aucun). */
  freeShippingThreshold: number;
  remainingForFreeShipping: number;
}

export const EMPTY_CART: CartView = {
  items: [],
  count: 0,
  subtotal: 0,
  freeShippingThreshold: 0,
  remainingForFreeShipping: 0,
};

async function identity() {
  const [session, jar] = await Promise.all([auth(), cookies()]);
  return { userId: session?.user?.id as string | undefined, sessionId: jar.get(CART_COOKIE)?.value };
}

/**
 * Panier courant. Si le client s'est connecté avec un panier invité en cours,
 * les deux sont fusionnés dans le panier du compte.
 */
export async function findCart(): Promise<ICart | null> {
  await connectDB();
  const { userId, sessionId } = await identity();

  const guest = sessionId ? await Cart.findOne({ sessionId, user: null }) : null;
  if (!userId) return guest;

  const mine = await Cart.findOne({ user: userId });
  if (!guest) return mine;
  if (!mine) {
    guest.user = new mongoose.Types.ObjectId(userId);
    guest.sessionId = undefined;
    await guest.save();
    return guest;
  }
  for (const item of guest.items) addLine(mine, item.product.toString(), item.selections, item.quantity, Infinity);
  await mine.save();
  await guest.deleteOne();
  return mine;
}

/** Panier courant, créé s'il n'existe pas (pose le cookie invité si besoin). */
async function findOrCreateCart(): Promise<ICart> {
  const existing = await findCart();
  if (existing) return existing;
  const { userId } = await identity();
  if (userId) return Cart.create({ user: userId, items: [] });

  const sessionId = crypto.randomUUID();
  (await cookies()).set(CART_COOKIE, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return Cart.create({ sessionId, items: [] });
}

function addLine(cart: ICart, productId: string, selections: Selection[], quantity: number, max: number) {
  const key = variantKey(selections);
  const existing = cart.items.find((i) => i.product.toString() === productId && (i.variantKey || "") === key);
  if (existing) {
    existing.quantity = clampQuantity(Math.min(existing.quantity + quantity, max));
  } else {
    cart.items.push({
      product: new mongoose.Types.ObjectId(productId),
      variantKey: key,
      selections,
      quantity: clampQuantity(Math.min(quantity, max)),
    } as ICartItem);
  }
}

type LeanProduct = Pick<IProduct, "name" | "slug" | "price" | "stock" | "sku" | "variants" | "images" | "isActive"> & {
  _id: mongoose.Types.ObjectId;
};

/** Transforme le document en vue affichable, prix et stocks recalculés. */
export async function toView(cart: ICart | null): Promise<CartView> {
  const settings = await getSettings();
  const threshold = settings.shipping.homeFreeThreshold;
  if (!cart || cart.items.length === 0) {
    return { ...EMPTY_CART, freeShippingThreshold: threshold, remainingForFreeShipping: threshold };
  }

  const ids = cart.items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids } })
    .select("name slug price stock sku variants images isActive")
    .lean<LeanProduct[]>();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items: CartLine[] = [];
  for (const item of cart.items) {
    const p = byId.get(item.product.toString());
    if (!p || !p.isActive) continue; // produit retiré : la ligne disparaît
    const r = resolveVariant(p, item.selections);
    if (!r.ok) continue; // option supprimée depuis l'ajout
    const quantity = clampQuantity(item.quantity);
    items.push({
      id: String(item._id),
      productId: p._id.toString(),
      name: p.name,
      slug: p.slug,
      image: p.images?.[0]?.url,
      variant: r.selections.length ? variantLabel(r.selections) : undefined,
      selections: r.selections,
      unitPrice: r.unitPrice,
      quantity,
      lineTotal: r.unitPrice * quantity,
      available: Math.max(0, r.available),
    });
  }

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return {
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    freeShippingThreshold: threshold,
    remainingForFreeShipping: remainingForFreeShipping(threshold, subtotal),
  };
}

export async function getCartView(): Promise<CartView> {
  return toView(await findCart());
}

export type CartMutation =
  | { ok: true; cart: CartView }
  | { ok: false; error: string; status: number; cart?: CartView };

export async function addToCart(productId: string, selections: Selection[], quantity: number): Promise<CartMutation> {
  if (!mongoose.isValidObjectId(productId)) return { ok: false, error: "Produit introuvable", status: 404 };
  await connectDB();
  const product = await Product.findOne({ _id: productId, isActive: true })
    .select("price stock sku variants")
    .lean<LeanProduct>();
  if (!product) return { ok: false, error: "Produit introuvable", status: 404 };

  const r = resolveVariant(product, selections);
  if (!r.ok) return { ok: false, error: r.error, status: 400 };
  if (r.available <= 0) return { ok: false, error: "Ce produit est en rupture de stock", status: 409 };

  const cart = await findOrCreateCart();
  const key = variantKey(r.selections);
  const already = cart.items.find((i) => i.product.toString() === productId && (i.variantKey || "") === key)?.quantity ?? 0;
  if (already >= r.available) {
    return { ok: false, error: `Il n'en reste que ${r.available} en stock`, status: 409, cart: await toView(cart) };
  }
  addLine(cart, productId, r.selections, clampQuantity(quantity), r.available);
  cart.abandonedEmailSent = false;
  await cart.save();
  return { ok: true, cart: await toView(cart) };
}

export async function updateCartLine(itemId: string, quantity: number): Promise<CartMutation> {
  const cart = await findCart();
  if (!cart) return { ok: false, error: "Panier introuvable", status: 404 };
  const idx = cart.items.findIndex((i) => String(i._id) === itemId);
  if (idx === -1) return { ok: false, error: "Article introuvable", status: 404, cart: await toView(cart) };

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
  } else {
    const line = cart.items[idx];
    const product = await Product.findById(line.product).select("price stock sku variants").lean<LeanProduct>();
    const r = product ? resolveVariant(product, line.selections) : null;
    const max = r && r.ok ? Math.max(1, r.available) : 1;
    line.quantity = clampQuantity(Math.min(quantity, max));
  }
  await cart.save();
  return { ok: true, cart: await toView(cart) };
}

/** Vide le panier après une commande payée. */
export async function clearCartForOrder(input: { userId?: string; cartId?: string }) {
  if (input.cartId) await Cart.deleteOne({ _id: input.cartId });
  else if (input.userId) await Cart.deleteOne({ user: input.userId });
}
