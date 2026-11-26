import Stripe from "stripe";
import { getApiKeys } from "./apikeys";

let instance: Stripe | null = null;
let lastKey = "";

export async function getStripe(): Promise<Stripe> {
  const keys = await getApiKeys();
  if (!keys.stripeSecretKey) {
    throw new Error("Clé Stripe non configurée (Admin > Réglages > Clés API, ou STRIPE_SECRET_KEY).");
  }
  if (!instance || lastKey !== keys.stripeSecretKey) {
    instance = new Stripe(keys.stripeSecretKey, { typescript: true });
    lastKey = keys.stripeSecretKey;
  }
  return instance;
}

export async function isStripeConfigured(): Promise<boolean> {
  const keys = await getApiKeys();
  return Boolean(keys.stripeSecretKey && keys.stripePublishableKey);
}

/**
 * Sommes-nous sur le site de production ? Sur Netlify, CONTEXT vaut
 * « production » uniquement pour le domaine public (les aperçus de déploiement
 * et les branches peuvent rester en mode test). Ailleurs, NODE_ENV fait foi,
 * sauf ALLOW_STRIPE_TEST_MODE=1 (recette sur un serveur de production).
 */
export function isLiveEnvironment(): boolean {
  if (process.env.CONTEXT) return process.env.CONTEXT === "production";
  return process.env.NODE_ENV === "production" && process.env.ALLOW_STRIPE_TEST_MODE !== "1";
}

export const STRIPE_TEST_MODE_ERROR =
  "Le paiement en ligne est momentanément indisponible. Merci de contacter la boutique avant de commander.";

/**
 * Garde-fou anti mode test. Une clé de test en production affiche au client
 * « commande confirmée » sans qu'aucun euro ne soit débité : la panne la plus
 * coûteuse possible, parce qu'invisible. On refuse donc tout paiement tant que
 * les clés ne sont pas des clés live sur le site public.
 */
export async function assertStripeLiveInProduction(): Promise<string | null> {
  if (!isLiveEnvironment()) return null;
  const keys = await getApiKeys();
  return keys.stripeSecretKey.startsWith("sk_live_") || keys.stripeSecretKey.startsWith("rk_live_")
    ? null
    : STRIPE_TEST_MODE_ERROR;
}
