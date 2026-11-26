/**
 * Toutes les adresses publiques de la boutique, au même endroit.
 *
 * Aucun composant n'écrit une URL à la main : changer un chemin ici le change
 * partout (liens, sitemap, JSON-LD, e-mails). Les anciennes adresses en anglais
 * du premier template sont redirigées en 301 dans next.config.ts.
 */
export const routes = {
  home: () => "/",
  shop: () => "/boutique",
  category: (slug: string) => `/boutique/${slug}`,
  product: (slug: string) => `/produit/${slug}`,
  search: (q: string) => `/boutique?q=${encodeURIComponent(q)}`,
  cart: () => "/panier",
  checkout: () => "/commande",
  orderConfirmation: (orderNumber: string) =>
    `/commande/confirmation?commande=${encodeURIComponent(orderNumber)}`,
  track: () => "/suivi-commande",
  login: (redirect?: string) =>
    redirect ? `/connexion?redirect=${encodeURIComponent(redirect)}` : "/connexion",
  register: () => "/inscription",
  forgotPassword: () => "/mot-de-passe-oublie",
  resetPassword: (token: string) =>
    `/reinitialiser-mot-de-passe?token=${encodeURIComponent(token)}`,
  account: () => "/compte",
  accountOrders: () => "/compte/commandes",
  accountOrder: (id: string) => `/compte/commandes/${id}`,
  accountAddresses: () => "/compte/adresses",
  accountProfile: () => "/compte/profil",
  accountWishlist: () => "/compte/favoris",
  blog: () => "/blog",
  post: (slug: string) => `/blog/${slug}`,
  about: () => "/a-propos",
  contact: () => "/contact",
  legal: (slug: LegalSlug) => `/${slug}`,
} as const;

export const LEGAL_SLUGS = [
  "cgv",
  "mentions-legales",
  "politique-de-retour",
  "confidentialite",
] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

/** Adresse publique du site, sans barre finale. */
export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.URL || // fournie par Netlify au build et à l'exécution
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/** Transforme un chemin (ou une URL déjà absolue) en URL absolue. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
