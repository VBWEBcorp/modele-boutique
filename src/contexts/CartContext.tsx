"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartView } from "@/lib/cart";
import type { Selection } from "@/lib/pricing";
import { toast } from "@/lib/toast";
import { track } from "@/lib/analytics";

export type { CartLine, CartView } from "@/lib/cart";

const EMPTY: CartView = { items: [], count: 0, subtotal: 0, freeShippingThreshold: 0, remainingForFreeShipping: 0 };

interface CartContextType {
  cart: CartView;
  ready: boolean;
  busy: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (input: { productId: string; selections?: Selection[]; quantity?: number; name?: string; price?: number }) => Promise<boolean>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextType | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}

async function request(method: string, body?: unknown): Promise<{ ok: boolean; data: CartView & { error?: string; cart?: CartView } }> {
  const res = await fetch("/api/cart", {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartView>(EMPTY);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { ok, data } = await request("GET");
      if (ok) setCart(data);
    } catch {
      // réseau coupé : on garde l'état affiché
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const apply = useCallback((ok: boolean, data: CartView & { error?: string; cart?: CartView }) => {
    if (ok) setCart(data);
    else {
      if (data.cart) setCart(data.cart);
      toast.error(data.error || "Une erreur est survenue, réessayez.");
    }
    return ok;
  }, []);

  const addItem = useCallback<CartContextType["addItem"]>(
    async ({ productId, selections = [], quantity = 1, name, price }) => {
      setBusy(true);
      try {
        const { ok, data } = await request("POST", { productId, selections, quantity });
        if (apply(ok, data)) {
          setIsOpen(true);
          track("add_to_cart", { id: productId, name, price, quantity });
        }
        return ok;
      } catch {
        toast.error("Connexion impossible, réessayez.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [apply]
  );

  const setQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      setBusy(true);
      try {
        const { ok, data } = await request("PATCH", { itemId, quantity });
        apply(ok, data);
      } finally {
        setBusy(false);
      }
    },
    [apply]
  );

  const removeItem = useCallback((itemId: string) => setQuantity(itemId, 0), [setQuantity]);

  const value = useMemo<CartContextType>(
    () => ({
      cart,
      ready,
      busy,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      setQuantity,
      removeItem,
      refresh,
    }),
    [cart, ready, busy, isOpen, addItem, setQuantity, removeItem, refresh]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
