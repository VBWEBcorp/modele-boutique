"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart, type CartLine } from "@/contexts/CartContext";
import { routes } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const { cart, isOpen, closeCart } = useCart();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeCart}
        aria-hidden
      />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Panier"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed right-0 top-0 z-[70] flex h-full w-full max-w-md flex-col bg-white outline-none transition-[transform,visibility] duration-300 ease-out ${
          isOpen ? "visible translate-x-0 shadow-2xl" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-lg font-semibold">
            Mon panier {cart.count > 0 && <span className="text-sm font-normal text-gray-400">({cart.count})</span>}
          </h2>
          <button type="button" onClick={closeCart} aria-label="Fermer le panier" className="-mr-2 p-2 text-gray-400 transition hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag size={48} className="mb-4 text-gray-200" aria-hidden />
            <p className="mb-1 font-medium text-gray-500">Votre panier est vide</p>
            <p className="mb-6 text-sm text-gray-400">Découvrez nos produits et ajoutez vos coups de cœur.</p>
            <Link href={routes.shop()} onClick={closeCart} className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800">
              Voir la boutique
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              {cart.items.map((item) => (
                <CartRow key={item.id} item={item} onNavigate={closeCart} />
              ))}
            </ul>

            <div className="space-y-3 border-t border-gray-100 px-6 py-4">
              <FreeShippingProgress threshold={cart.freeShippingThreshold} remaining={cart.remainingForFreeShipping} />
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Sous-total</span>
                <span className="text-lg font-bold">{formatPrice(cart.subtotal)}</span>
              </div>
              <p className="text-[12px] text-gray-400">Livraison et codes promo à l&apos;étape suivante.</p>
              <Link
                href={routes.checkout()}
                onClick={closeCart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
              >
                Commander <ArrowRight size={16} aria-hidden />
              </Link>
              <Link href={routes.cart()} onClick={closeCart} className="block py-1 text-center text-sm text-gray-500 transition hover:text-gray-700">
                Voir le panier
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function CartRow({ item, onNavigate, large = false }: { item: CartLine; onNavigate?: () => void; large?: boolean }) {
  const { setQuantity, removeItem, busy } = useCart();
  const size = large ? 96 : 72;
  return (
    <li className="flex gap-3">
      <Link href={routes.product(item.slug)} onClick={onNavigate} className="relative shrink-0 overflow-hidden rounded-xl bg-gray-100" style={{ width: size, height: size }}>
        {item.image ? (
          <Image src={item.image} alt={item.name} fill sizes={`${size}px`} className="object-cover" />
        ) : (
          <ShoppingBag size={20} className="m-auto h-full text-gray-300" aria-hidden />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={routes.product(item.slug)} onClick={onNavigate} className="line-clamp-2 text-sm font-medium hover:underline">
          {item.name}
        </Link>
        {item.variant && <p className="mt-0.5 text-xs text-gray-400">{item.variant}</p>}
        <p className="mt-1 text-sm font-semibold">{formatPrice(item.lineTotal)}</p>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center rounded-lg border border-gray-200">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              disabled={busy}
              onClick={() => setQuantity(item.id, item.quantity - 1)}
              className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-40"
            >
              <Minus size={12} />
            </button>
            <span className="w-7 text-center text-xs font-medium">{item.quantity}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              disabled={busy || item.quantity >= item.available}
              onClick={() => setQuantity(item.id, item.quantity + 1)}
              className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-40"
            >
              <Plus size={12} />
            </button>
          </div>
          <button type="button" aria-label={`Retirer ${item.name}`} onClick={() => removeItem(item.id)} className="p-1 text-gray-300 transition hover:text-red-500">
            <Trash2 size={14} />
          </button>
        </div>
        {item.quantity > item.available && (
          <p className="mt-1 text-xs font-medium text-amber-600">
            {item.available === 0 ? "Plus en stock" : `Plus que ${item.available} disponible${item.available > 1 ? "s" : ""}`}
          </p>
        )}
      </div>
    </li>
  );
}

export function FreeShippingProgress({ threshold, remaining }: { threshold: number; remaining: number }) {
  if (threshold <= 0) return null;
  if (remaining <= 0) {
    return <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-700">Livraison offerte !</p>;
  }
  const progress = Math.min(100, ((threshold - remaining) / threshold) * 100);
  return (
    <div>
      <p className="mb-1 text-xs text-gray-500">
        Plus que <strong className="text-gray-900">{formatPrice(remaining)}</strong> pour la livraison offerte
      </p>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-gray-900 transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
