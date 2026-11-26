import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { getContents, c } from "@/lib/content";
import { routes } from "@/lib/routes";
import { getSettings } from "@/lib/settings";
import { ManageCookiesButton } from "./FooterIslands";

const SOCIAL_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
};

/**
 * Pied de page : liens vers chaque catégorie (maillage interne), pages
 * d'information et coordonnées. Les réseaux n'apparaissent que s'ils sont
 * renseignés : jamais de lien « # » vers nulle part.
 */
export default async function Footer() {
  const [settings, categories, cms] = await Promise.all([
    getSettings(),
    getCategories(),
    getContents(["footer_about", "footer_copyright"]),
  ]);
  const year = new Date().getFullYear();
  const socials = Object.entries(settings.social).filter(([, url]) => url);

  const columns = [
    {
      title: "Boutique",
      links: [
        { href: routes.shop(), label: "Tous les produits" },
        ...categories.slice(0, 6).map((cat) => ({ href: routes.category(cat.slug), label: cat.name })),
      ],
    },
    {
      title: "Aide",
      links: [
        { href: routes.track(), label: "Suivre ma commande" },
        { href: routes.legal("politique-de-retour"), label: "Retours et remboursements" },
        { href: routes.contact(), label: "Nous contacter" },
        { href: routes.about(), label: "À propos" },
        ...(siteConfig.features.blog ? [{ href: routes.blog(), label: "Blog" }] : []),
      ],
    },
    {
      title: "Informations",
      links: [
        { href: routes.legal("cgv"), label: "Conditions générales de vente" },
        { href: routes.legal("mentions-legales"), label: "Mentions légales" },
        { href: routes.legal("confidentialite"), label: "Confidentialité" },
      ],
    },
  ];

  return (
    <footer className="mt-auto bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div>
            <p className="mb-3 text-lg font-bold">{settings.name}</p>
            <p className="mb-4 text-sm leading-relaxed text-gray-400">{c(cms, "footer_about", settings.description)}</p>
            {(settings.contact.email || settings.contact.phone) && (
              <ul className="space-y-1.5 text-sm text-gray-400">
                {settings.contact.email && (
                  <li>
                    <a href={`mailto:${settings.contact.email}`} className="transition hover:text-white">
                      {settings.contact.email}
                    </a>
                  </li>
                )}
                {settings.contact.phone && (
                  <li>
                    <a href={`tel:${settings.contact.phone.replace(/\s/g, "")}`} className="transition hover:text-white">
                      {settings.contact.phone}
                    </a>
                  </li>
                )}
                {settings.contact.address && <li>{settings.contact.address}</li>}
              </ul>
            )}
            {socials.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {socials.map(([key, url]) => (
                  <li key={key}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block rounded-lg bg-white/5 px-3 py-1.5 text-xs text-gray-300 transition hover:bg-white/10 hover:text-white"
                    >
                      {SOCIAL_LABELS[key] ?? key}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="mb-4 text-sm font-semibold text-white">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-gray-400 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-gray-500">{c(cms, "footer_copyright", `© ${year} ${settings.name}. Tous droits réservés.`)}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span>Paiement sécurisé : carte bancaire, Apple Pay, Google Pay</span>
            <ManageCookiesButton />
          </div>
        </div>
      </div>
    </footer>
  );
}
