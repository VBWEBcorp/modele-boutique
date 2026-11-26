import type { Metadata } from "next";
import Footer from "@/components/shop/Footer";
import Header from "@/components/shop/Header";
import NotFoundContent from "@/components/shop/NotFoundContent";
import ShopProviders from "@/components/shop/Providers";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false, follow: true } };

/**
 * 404 des adresses inconnues. Elle ne passe pas par le layout de la boutique :
 * en-tête, pied de page et panier sont donc montés ici.
 */
export default function NotFound() {
  return (
    <ShopProviders>
      <Header />
      <main id="contenu" className="flex flex-1 flex-col">
        <NotFoundContent />
      </main>
      <Footer />
    </ShopProviders>
  );
}
