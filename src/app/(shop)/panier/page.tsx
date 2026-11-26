import type { Metadata } from "next";
import CartView from "./CartView";
import Reassurance from "@/components/shop/Reassurance";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Mon panier", robots: { index: false, follow: true } };

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-gray-900">Mon panier</h1>
      <CartView />
      <div className="mt-12 rounded-2xl border border-gray-100 p-6">
        <Reassurance settings={settings} />
      </div>
    </div>
  );
}
