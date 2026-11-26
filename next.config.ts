import type { NextConfig } from "next";
import path from "node:path";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

/**
 * Domaines d'images autorisés pour next/image. Un domaine absent ne casse rien
 * de visible : /_next/image répond 400 et l'image manque, sans erreur.
 * - *.r2.dev et R2_PUBLIC_URL : le bucket Cloudflare du client ;
 * - app.vbweb.fr : couvertures des articles déposés par PHARE ;
 * - images.unsplash.com : catalogue de démonstration.
 */
const remotePatterns: RemotePattern[] = [
  { protocol: "https", hostname: "**.r2.dev" },
  { protocol: "https", hostname: "app.vbweb.fr" },
  { protocol: "https", hostname: "images.unsplash.com" },
];
if (process.env.R2_PUBLIC_URL) {
  try {
    const { hostname } = new URL(process.env.R2_PUBLIC_URL);
    if (!remotePatterns.some((p) => p.hostname === hostname)) remotePatterns.push({ protocol: "https", hostname });
  } catch {
    // R2_PUBLIC_URL illisible : les motifs par défaut restent actifs
  }
}

/** Anciennes adresses (template en anglais) : redirigées en 301, aucun lien perdu. */
const legacyRedirects = [
  ["/products", "/boutique"],
  ["/products/:slug", "/produit/:slug"],
  ["/cart", "/panier"],
  ["/checkout", "/commande"],
  ["/track", "/suivi-commande"],
  ["/login", "/connexion"],
  ["/register", "/inscription"],
  ["/account", "/compte"],
  ["/account/orders", "/compte/commandes"],
  ["/account/orders/:id", "/compte/commandes/:id"],
  ["/account/addresses", "/compte/adresses"],
  ["/account/profile", "/compte/profil"],
  ["/account/wishlist", "/compte/favoris"],
  ["/pages/a-propos", "/a-propos"],
  ["/pages/contact", "/contact"],
  ["/pages/cgv", "/cgv"],
  ["/pages/mentions-legales", "/mentions-legales"],
  ["/pages/politique-retour", "/politique-de-retour"],
  ["/pages/politique-confidentialite", "/confidentialite"],
].map(([source, destination]) => ({ source, destination, permanent: true }));

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://js.stripe.com\")" },
];

const nextConfig: NextConfig = {
  // Sans cela, Next remonte jusqu'au dossier parent (Desktop/Cursor) et ne
  // résout plus tailwindcss ni les autres dépendances du projet.
  turbopack: { root: path.resolve(".") },
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
