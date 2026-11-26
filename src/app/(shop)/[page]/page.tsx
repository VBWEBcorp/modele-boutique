import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContents } from "@/lib/content";
import { LEGAL_PAGES, toLegalSettings } from "@/lib/legal";
import { LEGAL_SLUGS, routes, type LegalSlug } from "@/lib/routes";
import { breadcrumbLd, graph, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { prepareArticleHtml } from "@/lib/article-html";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import JsonLd from "@/components/shop/JsonLd";

// Seules les pages légales existent à la racine : toute autre adresse répond
// 404 directement, sans requête en base.
export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return LEGAL_SLUGS.map((page) => ({ page }));
}

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const def = LEGAL_PAGES[page as LegalSlug];
  if (!def) return {};
  return pageMetadata({ title: def.title, description: def.description, path: routes.legal(page as LegalSlug) });
}

export default async function LegalPage({ params }: Props) {
  const { page } = await params;
  const def = LEGAL_PAGES[page as LegalSlug];
  if (!def) notFound();

  const [cms, settings] = await Promise.all([getContents([def.contentKey]), getSettings()]);
  const raw = cms[def.contentKey] || def.build(toLegalSettings(settings));
  const { html } = prepareArticleHtml(raw);
  const crumbs = [{ label: def.title, href: routes.legal(page as LegalSlug) }];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd data={graph(breadcrumbLd(crumbsToLd(crumbs)))} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{def.title}</h1>
      <div className="prose max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
