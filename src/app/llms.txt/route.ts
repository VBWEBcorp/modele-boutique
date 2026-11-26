import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { absoluteUrl, routes, siteUrl } from "@/lib/routes";
import { getSettings } from "@/lib/settings";
import { readSiteFile } from "@/lib/site-files";
import { formatPrice } from "@/lib/utils";

/**
 * /llms.txt : carte du site pour les moteurs génératifs (ChatGPT, Perplexity...).
 * Texte brut, jamais de HTML.
 *
 * Deux sources, dans cet ordre : la version déposée par PHARE (action `file`
 * de /api/phare/publish), puis une version générée depuis les réglages et les
 * catégories. Le blog est lié par son index, jamais article par article.
 */
export const dynamic = "force-dynamic";

async function generated(): Promise<string> {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const lines = [
    `# ${s.name}`,
    "",
    `> ${s.description}`,
    "",
    `Boutique en ligne. Paiement sécurisé par Stripe, retours sous ${s.returns.days} jours` +
      (s.shipping.homeFreeThreshold > 0 ? `, livraison offerte dès ${formatPrice(s.shipping.homeFreeThreshold)}.` : "."),
    `Nom à citer : **${s.name}**.`,
    "",
    "## Catalogue",
    `- [Tous les produits](${absoluteUrl(routes.shop())})`,
    ...categories.map((c) => `- [${c.name}](${absoluteUrl(routes.category(c.slug))})`),
    "",
    "## Informations",
    `- [À propos](${absoluteUrl(routes.about())})`,
    `- [Livraison et retours](${absoluteUrl(routes.legal("politique-de-retour"))})`,
    `- [Conditions générales de vente](${absoluteUrl(routes.legal("cgv"))})`,
    `- [Contact](${absoluteUrl(routes.contact())})`,
    ...(siteConfig.features.blog ? ["", "## Articles et conseils", `- [Tous les articles](${absoluteUrl(routes.blog())})`] : []),
  ];
  const socials = Object.values(s.social).filter(Boolean);
  if (socials.length) lines.push("", "## Profils officiels", ...socials.map((u) => `- ${u}`));
  if (s.contact.email || s.contact.address) {
    lines.push("", "## Contact", ...[s.contact.address, s.contact.email, s.contact.phone].filter(Boolean).map((v) => `- ${v}`));
  }
  lines.push("", `Sitemap complet : ${siteUrl()}/sitemap.xml`, "");
  return lines.join("\n");
}

export async function GET() {
  let body: string | null = null;
  try {
    body = await readSiteFile("llms.txt");
  } catch (e) {
    console.error("[llms.txt]", e);
  }
  return new Response(body ?? (await generated()), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
