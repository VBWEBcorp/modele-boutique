import Header from "@/components/shop/Header";
import Footer from "@/components/shop/Footer";
import PromoBanner from "@/components/shop/PromoBanner";
import PromoPopup from "@/components/shop/PromoPopup";
import ShopProviders from "@/components/shop/Providers";
import Analytics from "@/components/shop/Analytics";
import { getMarketing } from "@/lib/marketing";
import { getSettings } from "@/lib/settings";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [{ banner, popup }, settings] = await Promise.all([getMarketing(), getSettings()]);

  return (
    <ShopProviders>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-gray-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au contenu
      </a>
      {banner && <PromoBanner banner={banner} />}
      <Header />
      <main id="contenu" className="flex-1">
        {children}
      </main>
      <Footer />
      {popup && <PromoPopup popup={popup} />}
      <Analytics
        googleAnalyticsId={settings.analytics.googleAnalyticsId}
        metaPixelId={settings.analytics.metaPixelId}
        plausibleDomain={settings.analytics.plausibleDomain}
      />
    </ShopProviders>
  );
}
