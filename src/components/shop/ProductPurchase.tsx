"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { resolveVariant, type VariantLike } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { track } from "@/lib/analytics";
import { trackProductView } from "./RecentlyViewed";
import type { ProductCardData } from "@/lib/catalog";

interface Props {
  productId: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  variants: VariantLike[];
  card: ProductCardData;
  wishlistEnabled: boolean;
}

export default function ProductPurchase({ productId, name, price, compareAtPrice, stock, variants, card, wishlistEnabled }: Props) {
  const { addItem, busy } = useCart();
  const usable = useMemo(() => variants.filter((v) => v.options.length > 0), [variants]);

  // Présélection : la première option en stock de chaque dimension.
  const [choice, setChoice] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      usable.map((v) => [v.name, (v.options.find((o) => (o.stock ?? 0) > 0) ?? v.options[0]).value])
    )
  );
  const [quantity, setQuantity] = useState(1);
  const [showSticky, setShowSticky] = useState(false);
  // Repère toujours présent sous le bloc d'achat : la barre collante apparaît
  // quand il est passé au-dessus de l'écran (le bouton, lui, disparaît quand
  // une taille épuisée est choisie, et l'observer ne le retrouverait pas).
  const sentinelRef = useRef<HTMLDivElement>(null);

  const selections = usable.map((v) => ({ name: v.name, value: choice[v.name] }));
  const resolved = resolveVariant({ price, stock, variants: usable }, selections);
  const unitPrice = resolved.ok ? resolved.unitPrice : price;
  const available = resolved.ok ? resolved.available : 0;
  const soldOut = available <= 0;
  const discount = compareAtPrice && compareAtPrice > unitPrice ? Math.round(((compareAtPrice - unitPrice) / compareAtPrice) * 100) : 0;

  useEffect(() => {
    trackProductView(card);
    track("view_item", { id: productId, name, price });
  }, [card, productId, name, price]);

  useEffect(() => {
    setQuantity((q) => Math.max(1, Math.min(q, available || 1)));
  }, [available]);

  // Barre d'achat collante sur mobile quand le bouton principal sort de l'écran.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  async function add() {
    if (soldOut) return;
    await addItem({ productId, selections, quantity, name, price: unitPrice });
  }

  return (
    <>
      <div className="mt-4 flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-bold text-gray-900">{formatPrice(unitPrice)}</span>
        {discount > 0 && (
          <>
            <span className="text-lg text-gray-400 line-through">{formatPrice(compareAtPrice!)}</span>
            <span className="rounded-lg bg-red-50 px-2 py-0.5 text-sm font-semibold text-red-600">-{discount}%</span>
          </>
        )}
      </div>

      {usable.map((variant) => (
        <fieldset key={variant.name} className="mt-6">
          <legend className="mb-2 text-sm font-medium text-gray-900">
            {variant.name} : <span className="font-normal text-gray-500">{choice[variant.name]}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variant.options.map((option) => {
              const out = (option.stock ?? 0) <= 0;
              const selected = choice[variant.name] === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setChoice((c) => ({ ...c, [variant.name]: option.value }))}
                  className={`min-w-12 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    selected ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 text-gray-700 hover:border-gray-300"
                  } ${out ? "text-gray-400 line-through decoration-gray-300" : ""}`}
                >
                  {option.value}
                  {(option.priceModifier ?? 0) > 0 && <span className="ml-1 text-xs opacity-70">+{formatPrice(option.priceModifier!)}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      {soldOut ? (
        <StockAlertForm productId={productId} variant={selections.map((s) => s.value).join(" / ")} />
      ) : (
        <div className="mt-8 flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-gray-200">
            <button type="button" aria-label="Diminuer la quantité" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="p-3 text-gray-500 transition hover:text-gray-900">
              <Minus size={16} />
            </button>
            <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              onClick={() => setQuantity((q) => Math.min(available, q + 1, 99))}
              disabled={quantity >= available}
              className="p-3 text-gray-500 transition hover:text-gray-900 disabled:opacity-30"
            >
              <Plus size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={busy}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-900 px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-gray-800 hover:shadow-lg disabled:opacity-60"
          >
            <ShoppingBag size={18} aria-hidden />
            Ajouter au panier
          </button>
          {wishlistEnabled && <WishlistButton productId={productId} />}
        </div>
      )}

      <div ref={sentinelRef} aria-hidden />

      {!soldOut && available <= 5 && (
        <p className="mt-3 text-sm font-medium text-amber-600">
          Plus que {available} en stock{available > 1 ? "" : " : c'est le dernier"}.
        </p>
      )}

      {/* Barre collante mobile */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-gray-100 bg-white/95 p-3 backdrop-blur transition-transform duration-300 md:hidden ${
          showSticky && !soldOut ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!showSticky}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-gray-900">{name}</p>
            <p className="text-[13px] font-bold text-gray-900">{formatPrice(unitPrice)}</p>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={busy}
            tabIndex={showSticky ? 0 : -1}
            className="rounded-xl bg-gray-900 px-5 py-3 text-[14px] font-semibold text-white disabled:opacity-60"
          >
            Ajouter
          </button>
        </div>
      </div>
    </>
  );
}

function WishlistButton({ productId }: { productId: string }) {
  const [on, setOn] = useState(false);

  async function toggle() {
    const res = await fetch("/api/wishlist", {
      method: on ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (res.status === 401) {
      toast.error("Connectez-vous pour enregistrer vos favoris");
      return;
    }
    if (!res.ok) {
      toast.error("Favoris indisponibles pour le moment");
      return;
    }
    setOn(!on);
    toast.success(on ? "Retiré des favoris" : "Ajouté aux favoris");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={`rounded-xl border p-3.5 transition ${
        on ? "border-red-200 bg-red-50 text-red-500" : "border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-500"
      }`}
    >
      <Heart size={18} className={on ? "fill-red-500" : ""} />
    </button>
  );
}

function StockAlertForm({ productId, variant }: { productId: string; variant?: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/stock-alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, productId, variant }),
    });
    if (res.ok) setSent(true);
    else toast.error("Inscription impossible, vérifiez l'adresse e-mail");
  }

  if (sent) {
    return (
      <p className="mt-8 rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
        C&apos;est noté : nous vous écrivons dès le retour en stock.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 rounded-2xl border border-gray-100 p-4">
      <p className="text-sm font-semibold text-gray-900">Épuisé pour le moment</p>
      <p className="mt-0.5 text-[13px] text-gray-500">Laissez votre e-mail, on vous prévient dès son retour.</p>
      <div className="mt-3 flex gap-2">
        <label className="sr-only" htmlFor="stock-alert-email">Adresse e-mail</label>
        <input
          id="stock-alert-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.fr"
          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
        />
        <button type="submit" className="rounded-xl bg-gray-900 px-5 text-sm font-semibold text-white hover:bg-gray-800">
          Me prévenir
        </button>
      </div>
    </form>
  );
}
