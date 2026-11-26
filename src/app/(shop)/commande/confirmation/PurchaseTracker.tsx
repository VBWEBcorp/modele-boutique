"use client";

import { useEffect } from "react";
import { useCart } from "@/contexts/CartContext";
import { track } from "@/lib/analytics";

/** Conversion « purchase » envoyée une seule fois par commande, et panier affiché vidé. */
export default function PurchaseTracker({
  orderNumber,
  total,
  items,
}: {
  orderNumber: string;
  total: number;
  items: { id: string; name: string; price: number; quantity: number }[];
}) {
  const { refresh } = useCart();

  useEffect(() => {
    refresh();
    const key = `purchase_tracked_${orderNumber}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    // Laisse aux scripts de mesure (chargés après consentement) le temps d'arriver.
    const t = setTimeout(() => {
      try {
        sessionStorage.setItem(key, "1");
      } catch {}
      track("purchase", { value: total, transactionId: orderNumber, items });
    }, 1200);
    return () => clearTimeout(t);
  }, [orderNumber, total, items, refresh]);

  return null;
}
