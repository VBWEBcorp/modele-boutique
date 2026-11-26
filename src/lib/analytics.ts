"use client";

/**
 * Événements e-commerce envoyés aux outils de mesure chargés (GA4, Meta).
 * Si un outil n'est pas chargé (pas de consentement, pas d'identifiant),
 * l'appel ne fait rien : on peut appeler `track` partout sans condition.
 */

type Item = { id: string; name?: string; price?: number; quantity?: number };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const euros = (cents?: number) => (typeof cents === "number" ? cents / 100 : undefined);

const META_EVENTS: Record<string, string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
};

export function track(
  event: "view_item" | "add_to_cart" | "begin_checkout" | "purchase",
  data: Item | { items: Item[]; value: number; transactionId?: string }
) {
  if (typeof window === "undefined") return;
  const items = "items" in data ? data.items : [data];
  const value =
    "value" in data ? data.value : (data.price ?? 0) * (data.quantity ?? 1);

  try {
    window.gtag?.("event", event, {
      currency: "EUR",
      value: euros(value),
      ...("transactionId" in data && data.transactionId ? { transaction_id: data.transactionId } : {}),
      items: items.map((i) => ({ item_id: i.id, item_name: i.name, price: euros(i.price), quantity: i.quantity ?? 1 })),
    });
    window.fbq?.("track", META_EVENTS[event], {
      currency: "EUR",
      value: euros(value),
      content_ids: items.map((i) => i.id),
      content_type: "product",
    });
  } catch {
    // un script de mesure en erreur ne doit jamais casser l'achat
  }
}
