"use client";

import type { ReactNode } from "react";
import { CartProvider } from "@/contexts/CartContext";
import { Toaster } from "@/lib/toast";
import CartDrawer from "./CartDrawer";
import CookieConsent from "./CookieConsent";

/**
 * Contexte client de la boutique : panier, notifications, consentement.
 * Volontairement sans SessionProvider : seules les pages compte et connexion
 * en ont besoin (voir AuthProvider), la boutique s'affiche sans session.
 */
export default function ShopProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <CookieConsent />
      <Toaster />
    </CartProvider>
  );
}
