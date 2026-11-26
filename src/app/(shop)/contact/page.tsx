import type { Metadata } from "next";
import Link from "next/link";
import { Clock, PackageSearch, RotateCcw } from "lucide-react";
import { c, getContents } from "@/lib/content";
import { routes } from "@/lib/routes";
import { breadcrumbLd, graph, pageMetadata } from "@/lib/seo";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import ContactForm from "@/components/shop/ContactForm";
import JsonLd from "@/components/shop/JsonLd";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getContents(["page_contact_title", "page_contact_subtitle"]);
  return pageMetadata({
    title: c(cms, "page_contact_title", "Nous contacter"),
    description: c(cms, "page_contact_subtitle", "Une question sur un produit ou une commande ? Écrivez-nous, nous répondons sous 24 heures ouvrées."),
    path: routes.contact(),
  });
}

/**
 * Page contact : un seul canal, le formulaire. Les coordonnées restent dans le
 * pied de page ; la colonne de droite répond aux questions les plus fréquentes
 * (où est mon colis, comment retourner un article) sans écrire.
 */
export default async function ContactPage() {
  const cms = await getContents(["page_contact_title", "page_contact_subtitle", "page_contact_hours"]);
  const crumbs = [{ label: "Contact", href: routes.contact() }];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <JsonLd data={graph(breadcrumbLd(crumbsToLd(crumbs)))} />
      <Breadcrumbs items={crumbs} />
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{c(cms, "page_contact_title", "Nous contacter")}</h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-500">
          {c(cms, "page_contact_subtitle", "Une question sur un produit ou une commande ? Écrivez-nous, nous répondons sous 24 heures ouvrées.")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 lg:col-span-2">
          <ContactForm />
        </div>
        <aside className="space-y-3">
          {[
            { icon: PackageSearch, title: "Où en est ma commande ?", text: "Numéro de commande et e-mail suffisent.", href: routes.track(), cta: "Suivre ma commande" },
            { icon: RotateCcw, title: "Retourner un article", text: "Délais et démarche en une page.", href: routes.legal("politique-de-retour"), cta: "Voir la procédure" },
          ].map((b) => (
            <Link key={b.href} href={b.href} className="block rounded-2xl border border-gray-100 p-5 transition hover:border-gray-200 hover:shadow-sm">
              <b.icon size={18} className="mb-2 text-gray-700" aria-hidden />
              <p className="text-sm font-semibold text-gray-900">{b.title}</p>
              <p className="mt-0.5 text-[13px] text-gray-500">{b.text}</p>
              <p className="mt-2 text-[13px] font-medium text-gray-900 underline underline-offset-2">{b.cta}</p>
            </Link>
          ))}
          <div className="rounded-2xl bg-gray-50 p-5">
            <Clock size={18} className="mb-2 text-gray-700" aria-hidden />
            <p className="text-sm font-semibold text-gray-900">Délai de réponse</p>
            <p className="mt-0.5 text-[13px] text-gray-500">{c(cms, "page_contact_hours", "Du lundi au vendredi, réponse sous 24 heures ouvrées.")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
