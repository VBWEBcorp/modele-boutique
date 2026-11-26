"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { CartRow, FreeShippingProgress } from "@/components/shop/CartDrawer";
import { routes } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";

export default function CartView() {
  const { cart, ready } = useCart();

  if (!ready) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-2xl bg-gray-50 py-20 text-center">
        <ShoppingBag size={44} className="mx-auto mb-4 text-gray-300" aria-hidden />
        <p className="text-lg font-medium text-gray-600">Votre panier est vide</p>
        <Link href={routes.shop()} className="mt-6 inline-block rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
          Découvrir la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <ul className="space-y-5 rounded-2xl border border-gray-100 p-5 sm:p-6">
        {cart.items.map((item) => (
          <CartRow key={item.id} item={item} large />
        ))}
      </ul>
      <aside className="h-fit space-y-4 rounded-2xl border border-gray-100 p-6 lg:sticky lg:top-24">
        <FreeShippingProgress threshold={cart.freeShippingThreshold} remaining={cart.remainingForFreeShipping} />
        <div className="flex items-baseline justify-between">
          <span className="text-gray-500">Sous-total</span>
          <span className="text-2xl font-bold">{formatPrice(cart.subtotal)}</span>
        </div>
        <p className="text-[12px] text-gray-400">Livraison et codes promo calculés à l&apos;étape suivante.</p>
        <Link
          href={routes.checkout()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-4 text-[15px] font-semibold text-white transition hover:bg-gray-800"
        >
          Passer commande <ArrowRight size={16} aria-hidden />
        </Link>
        <Link href={routes.shop()} className="block text-center text-sm text-gray-500 hover:text-gray-800">
          Continuer mes achats
        </Link>
      </aside>
    </div>
  );
}
