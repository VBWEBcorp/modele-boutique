import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { siteConfig } from "@/config/site";
import User from "@/models/User";
import CheckoutForm from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Paiement sécurisé",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [session, settings] = await Promise.all([auth(), getSettings()]);

  // Client connecté : on préremplit, pour qu'il n'ait plus qu'à payer.
  let prefill = { email: "", name: "", phone: "", street: "", zip: "", city: "", country: "FR" };
  if (session?.user?.id) {
    await connectDB();
    const user = await User.findById(session.user.id).select("email name phone addresses").lean();
    const address = user?.addresses?.find((a) => a.isDefault) ?? user?.addresses?.[0];
    prefill = {
      email: user?.email || "",
      name: user?.name || "",
      phone: user?.phone || "",
      street: address?.street || "",
      zip: address?.zip || "",
      city: address?.city || "",
      country: address?.country || "FR",
    };
  }

  return (
    <CheckoutForm
      prefill={prefill}
      loggedIn={Boolean(session?.user)}
      accountOnCheckout={siteConfig.features.accountOnCheckout}
      countries={siteConfig.shipping.countries}
      pickup={{ enabled: settings.shipping.pickupEnabled, brandCode: settings.shipping.mondialRelayBrandCode }}
      returnsDays={settings.returns.days}
    />
  );
}
