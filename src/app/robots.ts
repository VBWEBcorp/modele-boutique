import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/routes";

/**
 * Pages privées ou sans valeur pour un moteur : panier, paiement, compte,
 * admin, API, et les variantes triées ou filtrées du catalogue (doublons).
 * Hors production (aperçus Netlify), tout est fermé pour ne pas indexer un
 * site de test.
 */
export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.CONTEXT ? process.env.CONTEXT === "production" : process.env.NODE_ENV === "production";
  if (!isProduction) return { rules: [{ userAgent: "*", disallow: "/" }] };

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/panier", "/commande", "/compte", "/connexion", "/inscription", "/*?*tri=", "/*?*stock="],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
