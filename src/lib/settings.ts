import { cache } from "react";
import { siteConfig } from "@/config/site";
import { connectDB } from "./db";
import SiteSettings, { type ISiteSettings } from "@/models/SiteSettings";
import type { ShippingRules, TaxRules } from "./pricing";

/**
 * Réglages de la boutique tels que le site les utilise : les valeurs de
 * src/config/site.ts, recouvertes par ce que la commerçante a saisi dans
 * l'admin. Les clés API n'y figurent JAMAIS (voir lib/apikeys.ts) : ce
 * document peut partir vers le navigateur sans risque.
 */
export interface ShopSettings {
  name: string;
  description: string;
  logo?: string;
  contact: { email: string; phone: string; address: string };
  social: Partial<Record<keyof typeof siteConfig.social, string>>;
  shipping: ShippingRules & {
    homeEnabled: boolean;
    pickupEnabled: boolean;
    mondialRelayBrandCode: string;
    handlingDays: [number, number];
    transitDays: [number, number];
  };
  returns: { days: number; free: boolean };
  tax: TaxRules & { label: string };
  legal: { legalForm: string; capital: string; siret: string; tva: string; rcs: string };
  analytics: { googleAnalyticsId: string; plausibleDomain: string; metaPixelId: string };
  googleSiteVerification: string;
}

/** Valeur par défaut du schéma, jamais une vraie destination. */
const PLACEHOLDER_EMAIL = "contact@example.com";

const pick = (value: string | undefined | null, fallback: string) =>
  value && value.trim() ? value.trim() : fallback;

function defaultAddress(): string {
  const c = siteConfig.contact;
  return [c.street, [c.zip, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

export function buildSettings(doc: Partial<ISiteSettings> | null): ShopSettings {
  const s = doc || {};
  const ship = s.shipping || {};
  const contactEmail = s.contactEmail && s.contactEmail !== PLACEHOLDER_EMAIL ? s.contactEmail : "";
  const shopName = s.shopName && s.shopName !== "Ma Boutique" ? s.shopName : siteConfig.name;

  return {
    name: shopName,
    description: pick(s.shopDescription, siteConfig.description),
    logo: s.shopLogo || undefined,
    contact: {
      email: pick(contactEmail, siteConfig.contact.email),
      phone: pick(s.contactPhone, siteConfig.contact.phone),
      address: pick(s.address, defaultAddress()),
    },
    social: Object.fromEntries(
      Object.keys(siteConfig.social).map((k) => [
        k,
        pick((s.social as Record<string, string> | undefined)?.[k], siteConfig.social[k as keyof typeof siteConfig.social]),
      ])
    ),
    shipping: {
      homeRate: ship.homeRate ?? siteConfig.shipping.homeRate,
      homeFreeThreshold: ship.homeFreeThreshold ?? siteConfig.shipping.homeFreeThreshold,
      pickupRate: ship.pickupRate ?? siteConfig.shipping.pickupRate,
      pickupFreeThreshold: ship.pickupFreeThreshold ?? siteConfig.shipping.pickupFreeThreshold,
      homeEnabled: ship.homeDeliveryEnabled ?? true,
      pickupEnabled: Boolean(ship.mondialRelayEnabled && s.apiKeys?.mondialRelayBrandCode),
      mondialRelayBrandCode: s.apiKeys?.mondialRelayBrandCode || "",
      handlingDays: siteConfig.shipping.handlingDays,
      transitDays: siteConfig.shipping.transitDays,
    },
    returns: {
      days: s.returns?.days ?? siteConfig.returns.days,
      free: s.returns?.free ?? siteConfig.returns.free,
    },
    tax: {
      rate: s.tax?.rate ?? siteConfig.tax.rate,
      pricesIncludeTax: s.tax?.pricesIncludeTax ?? siteConfig.tax.pricesIncludeTax,
      label: s.tax?.label || "TVA",
    },
    legal: {
      legalForm: s.legal?.legalForm || "",
      capital: s.legal?.capital || "",
      siret: s.legal?.siret || "",
      tva: s.legal?.tva || "",
      rcs: s.legal?.rcs || "",
    },
    analytics: {
      googleAnalyticsId: s.analytics?.googleAnalyticsId || "",
      plausibleDomain: s.analytics?.plausibleDomain || "",
      metaPixelId: s.analytics?.metaPixelId || "",
    },
    googleSiteVerification:
      s.seo?.googleSiteVerification || process.env.GOOGLE_SITE_VERIFICATION || "",
  };
}

let memo: { value: ShopSettings; at: number } | null = null;
const TTL = 30 * 1000;

async function load(): Promise<ShopSettings> {
  if (memo && Date.now() - memo.at < TTL) return memo.value;
  try {
    await connectDB();
    const doc = await SiteSettings.findOne().lean<ISiteSettings>();
    memo = { value: buildSettings(doc), at: Date.now() };
  } catch (err) {
    // Base injoignable : le site reste lisible avec la configuration du dépôt.
    console.error("[settings] lecture impossible, valeurs par défaut :", err);
    return buildSettings(null);
  }
  return memo.value;
}

/** Réglages de la boutique, lus une fois par requête et 30 s entre requêtes. */
export const getSettings = cache(load);

/** À appeler après chaque enregistrement des réglages. */
export function invalidateSettingsCache() {
  memo = null;
}
