import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/config/site";
import { prepareArticleHtml } from "@/lib/article-html";
import { getPost } from "@/lib/blog";
import { absoluteUrl, routes } from "@/lib/routes";
import { articleLd, breadcrumbLd, graph, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { formatDay } from "@/lib/utils";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import JsonLd from "@/components/shop/JsonLd";

export const revalidate = 300;

// Liste vide : chaque page est générée à sa première visite puis servie depuis
// le cache (sans cette fonction, Next la recalcule à chaque requête).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Article introuvable", robots: { index: false } };
  const meta = pageMetadata({
    title: post.seo?.metaTitle || post.title,
    description: post.seo?.metaDescription || post.excerpt || post.title,
    path: routes.post(post.slug),
    type: "article",
    image: post.coverImage ? { url: post.coverImage, alt: post.coverImageAlt || post.title } : undefined,
  });
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      ...(post.publishedAt ? { publishedTime: new Date(post.publishedAt).toISOString() } : {}),
      ...(post.updatedAt ? { modifiedTime: new Date(post.updatedAt).toISOString() } : {}),
    },
  };
}

/** Les médias de PHARE (« /api/media/... ») sont servis par PHARE, pas par le site. */
const PHARE_ORIGIN = (process.env.PHARE_MEDIA_ORIGIN || "https://app.vbweb.fr").replace(/\/+$/, "");

/** Le JSON-LD de PHARE est repris tel quel ; ses images relatives sont rendues absolues. */
function pharJsonLd(raw: string): unknown | null {
  try {
    const data = JSON.parse(raw);
    const fix = (v: unknown): unknown => {
      if (typeof v === "string" && v.startsWith("/api/media/")) return `${PHARE_ORIGIN}${v}`;
      if (typeof v === "string" && /^\/(images?|uploads?)\//.test(v)) return absoluteUrl(v);
      if (Array.isArray(v)) return v.map(fix);
      if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]));
      return v;
    };
    return fix(data);
  } catch {
    return null;
  }
}

export default async function BlogPostPage({ params }: Props) {
  if (!siteConfig.features.blog) notFound();
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPost(slug), getSettings()]);
  if (!post) notFound();

  const { html, toc, hasInlineToc } = prepareArticleHtml(post.content);
  const outline = toc.filter((t) => t.level === 2);
  const crumbs = [
    { label: "Blog", href: routes.blog() },
    { label: post.title, href: routes.post(post.slug) },
  ];
  const ld = (post.jsonLd && pharJsonLd(post.jsonLd)) || null;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <JsonLd
        data={graph(
          !ld &&
            articleLd(
              {
                title: post.title,
                description: post.seo?.metaDescription || post.excerpt || post.title,
                slug: post.slug,
                image: post.coverImage,
                author: post.author?.name,
                publishedAt: post.publishedAt,
                updatedAt: post.updatedAt,
              },
              settings
            ),
          breadcrumbLd(crumbsToLd(crumbs))
        )}
      />
      {ld ? <JsonLd data={ld} /> : null}

      <Breadcrumbs items={crumbs} />

      {post.category && <p className="text-xs uppercase tracking-wide text-gray-500">{post.category}</p>}
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 lg:text-4xl">{post.title}</h1>
      <p className="mt-4 flex items-center gap-3 text-sm text-gray-500">
        {post.author?.name && (
          <>
            <span>{post.author.name}</span>
            <span aria-hidden>·</span>
          </>
        )}
        {post.publishedAt && <time dateTime={new Date(post.publishedAt).toISOString()}>{formatDay(post.publishedAt)}</time>}
      </p>

      {post.coverImage && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl bg-gray-100">
          <Image src={post.coverImage} alt={post.coverImageAlt || post.title} fill priority className="object-cover" sizes="(max-width: 768px) 100vw, 768px" />
        </div>
      )}

      {!hasInlineToc && outline.length >= 3 && (
        <nav className="toc" aria-label="Sommaire">
          <p className="text-sm font-semibold text-gray-900">Sommaire</p>
          <ol>
            {outline.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`}>{t.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="prose mt-8 max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: html }} />

      {post.tags && post.tags.length > 0 && (
        <ul className="mt-8 flex flex-wrap gap-2 border-t border-gray-100 pt-6">
          {post.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
              {tag}
            </li>
          ))}
        </ul>
      )}

      <aside className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gray-950 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-lg font-semibold">Envie de passer à la pratique ?</p>
          <p className="text-sm text-gray-400">Découvrez la sélection {settings.name}.</p>
        </div>
        <Link href={routes.shop()} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100">
          Voir la boutique <ArrowRight size={16} aria-hidden />
        </Link>
      </aside>
    </article>
  );
}
