import { connectDB } from "./db";
import SiteSettings from "@/models/SiteSettings";
import { resoudreExpediteur } from "./expediteur";
import { siteConfig } from "@/config/site";
import { siteUrl } from "./routes";

/**
 * Clés des services tiers. SERVEUR UNIQUEMENT : rien de ce module ne doit
 * partir vers le navigateur (la route publique des réglages ne les lit pas).
 *
 * La base (Admin > Réglages > Clés API) passe avant les variables
 * d'environnement : une clé corrigée dans l'admin s'applique sans redéployer.
 */
export interface ApiKeys {
  stripeSecretKey: string;
  stripePublishableKey: string;
  stripeWebhookSecret: string;
  sendcloudPublicKey: string;
  sendcloudSecretKey: string;
  resendApiKey: string;
  resendFromEmail: string;
  resendWebhookSecret: string;
}

let cachedKeys: ApiKeys | null = null;
let cacheTime = 0;
const CACHE_TTL = 60 * 1000;

export async function getApiKeys(): Promise<ApiKeys> {
  if (cachedKeys && Date.now() - cacheTime < CACHE_TTL) return cachedKeys;

  await connectDB();
  const settings = await SiteSettings.findOne().select("shopName apiKeys").lean();
  const db = settings?.apiKeys || {};
  const shopName = settings?.shopName || siteConfig.name;

  cachedKeys = {
    stripeSecretKey: db.stripeSecretKey || process.env.STRIPE_SECRET_KEY || "",
    stripePublishableKey:
      db.stripePublishableKey ||
      process.env.STRIPE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
      "",
    stripeWebhookSecret: db.stripeWebhookSecret || process.env.STRIPE_WEBHOOK_SECRET || "",
    sendcloudPublicKey: db.sendcloudPublicKey || process.env.SENDCLOUD_PUBLIC_KEY || "",
    sendcloudSecretKey: db.sendcloudSecretKey || process.env.SENDCLOUD_SECRET_KEY || "",
    resendApiKey: db.resendApiKey || process.env.RESEND_API_KEY || "",
    resendWebhookSecret: db.resendWebhookSecret || process.env.RESEND_WEBHOOK_SECRET || "",
    // Une adresse d'essai Resend est écartée au profit du domaine du site,
    // seul capable d'écrire aux clients. Voir lib/expediteur.ts.
    resendFromEmail: resoudreExpediteur({
      configuree: db.resendFromEmail || process.env.RESEND_FROM_EMAIL || "",
      nomBoutique: shopName,
      urlSite: siteUrl(),
    }),
  };

  cacheTime = Date.now();
  return cachedKeys;
}

export function invalidateApiKeysCache() {
  cachedKeys = null;
  cacheTime = 0;
}

/** Noms des champs secrets de `apiKeys`, masqués dans les réponses de l'admin. */
export const SECRET_KEY_FIELDS = [
  "stripeSecretKey",
  "stripeWebhookSecret",
  "sendcloudSecretKey",
  "resendApiKey",
  "resendWebhookSecret",
] as const;

/** « sk_live_51H...xYz9 » devient « •••• xYz9 » : l'admin voit qu'une clé est posée, sans la lire. */
export function maskSecret(value?: string): string {
  if (!value) return "";
  return `•••• ${value.slice(-4)}`;
}

export function isMasked(value: unknown): boolean {
  return typeof value === "string" && value.startsWith("••••");
}
