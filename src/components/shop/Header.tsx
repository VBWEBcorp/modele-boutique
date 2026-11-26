import Image from "next/image";
import Link from "next/link";
import { User } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { routes } from "@/lib/routes";
import { getSettings } from "@/lib/settings";
import { CartButton, HeaderShell, MobileMenu } from "./HeaderIslands";
import SearchPanel from "./SearchPanel";

/**
 * En-tête rendu côté serveur. Seuls le panier, la recherche et le menu mobile
 * sont interactifs : la page n'a plus besoin de la session Auth.js pour
 * s'afficher (le lien « compte » mène à la connexion si besoin).
 */
export default async function Header() {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const nav = siteConfig.nav.filter((l) => l.href !== routes.blog() || siteConfig.features.blog);
  const mobileLinks = [
    ...nav.slice(0, 1),
    ...categories.map((c) => ({ href: routes.category(c.slug), label: c.name })),
    ...nav.slice(1),
    { href: routes.account(), label: "Mon compte" },
    { href: routes.track(), label: "Suivre ma commande" },
  ];

  return (
    <HeaderShell>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <MobileMenu links={mobileLinks} />
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-gray-900">
            {settings.logo ? (
              <Image src={settings.logo} alt={settings.name} width={140} height={36} className="h-8 w-auto" priority />
            ) : (
              settings.name
            )}
          </Link>
        </div>

        <div className="flex items-center gap-1">
          <nav aria-label="Menu principal" className="mr-1 hidden items-center gap-1 lg:flex">
            {nav.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-4 py-2 text-[13px] font-medium text-gray-600 transition-colors hover:bg-gray-100/70 hover:text-gray-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <SearchPanel />
          <Link
            href={routes.account()}
            aria-label="Mon compte"
            className="rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-gray-100/70 hover:text-gray-900"
          >
            <User size={18} />
          </Link>
          <CartButton />
        </div>
      </div>
    </HeaderShell>
  );
}
