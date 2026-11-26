import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { c, getContents } from "@/lib/content";
import { prepareArticleHtml } from "@/lib/article-html";
import { routes } from "@/lib/routes";
import { breadcrumbLd, graph, organizationLd, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import JsonLd from "@/components/shop/JsonLd";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const [cms, settings] = await Promise.all([getContents(["page_about_title", "page_about_subtitle"]), getSettings()]);
  return pageMetadata({
    title: c(cms, "page_about_title", `À propos de ${settings.name}`),
    description: c(cms, "page_about_subtitle", settings.description),
    path: routes.about(),
  });
}

export default async function AboutPage() {
  const [cms, settings] = await Promise.all([
    getContents(["page_about_title", "page_about_subtitle", "page_about", "page_about_image"]),
    getSettings(),
  ]);
  const title = c(cms, "page_about_title", `À propos de ${settings.name}`);
  const subtitle = c(cms, "page_about_subtitle", settings.description);
  const html = cms.page_about ? prepareArticleHtml(cms.page_about).html : "";
  const crumbs = [{ label: "À propos", href: routes.about() }];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd data={graph(organizationLd(settings), breadcrumbLd(crumbsToLd(crumbs)))} />
      <Breadcrumbs items={crumbs} />
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 text-gray-500">{subtitle}</p>}
      </header>

      {cms.page_about_image && (
        <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-2xl border border-gray-100 bg-gray-50">
          <Image src={cms.page_about_image} alt={title} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
        </div>
      )}

      {html ? (
        <div className="prose max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="py-12 text-center text-gray-500">
          {settings.name} sélectionne chaque produit avec soin et l&apos;expédie rapidement. Ce texte se modifie dans Admin, Contenu.
        </p>
      )}

      <div className="mt-12 text-center">
        <Link href={routes.shop()} className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
          Découvrir la boutique <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
