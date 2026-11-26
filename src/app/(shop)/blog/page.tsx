import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { listPosts } from "@/lib/blog";
import { c, getContents } from "@/lib/content";
import { routes } from "@/lib/routes";
import { breadcrumbLd, graph, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { formatDay } from "@/lib/utils";
import Breadcrumbs, { crumbsToLd } from "@/components/shop/Breadcrumbs";
import JsonLd from "@/components/shop/JsonLd";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [settings, cms] = await Promise.all([getSettings(), getContents(["blog_title", "blog_subtitle"])]);
  return pageMetadata({
    title: c(cms, "blog_title", "Blog : conseils et actualités"),
    description: c(cms, "blog_subtitle", `Guides, conseils et nouveautés de ${settings.name}.`),
    path: routes.blog(),
  });
}

export default async function BlogPage() {
  if (!siteConfig.features.blog) notFound();
  const [posts, cms] = await Promise.all([listPosts(), getContents(["blog_title", "blog_subtitle"])]);
  const crumbs = [{ label: "Blog", href: routes.blog() }];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <JsonLd data={graph(breadcrumbLd(crumbsToLd(crumbs)))} />
      <Breadcrumbs items={crumbs} />
      <header className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">{c(cms, "blog_title", "Blog")}</h1>
        {cms.blog_subtitle && <p className="mt-3 text-gray-500">{cms.blog_subtitle}</p>}
      </header>

      {posts.length === 0 ? (
        <p className="py-20 text-center text-gray-500">Aucun article pour le moment.</p>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <li key={post.slug}>
              <Link
                href={routes.post(post.slug)}
                className="group block h-full overflow-hidden rounded-2xl border border-gray-100 bg-white transition-shadow duration-300 hover:shadow-lg"
              >
                {post.coverImage && (
                  <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                    <Image
                      src={post.coverImage}
                      alt={post.coverImageAlt || ""}
                      fill
                      priority={i < 3}
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  </div>
                )}
                <div className="p-5">
                  {post.category && <span className="text-xs uppercase tracking-wide text-gray-500">{post.category}</span>}
                  <h2 className="mt-1 line-clamp-2 text-lg font-semibold text-gray-900 transition group-hover:text-gray-600">{post.title}</h2>
                  {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-gray-500">{post.excerpt}</p>}
                  {post.publishedAt && (
                    <time dateTime={new Date(post.publishedAt).toISOString()} className="mt-4 block text-xs text-gray-400">
                      {formatDay(post.publishedAt)}
                    </time>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
