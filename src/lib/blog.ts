import { cache } from "react";
import { connectDB } from "./db";

/*
 * Une erreur de base ne doit JAMAIS devenir un 404 ni une liste vide : Next met ce résultat en
 * cache (revalidate) et Netlify le ressert périmé bien plus longtemps. Mesuré sur un site client
 * le 04/11/2026 : quatre articles indexés par Google ont répondu 404 pendant plus de deux heures
 * après une erreur de quelques secondes. On ne garde le repli que sans base configurée (site
 * lisible sans base, décision du 05/10/2026) et pendant le build ; à l'exécution, l'erreur
 * remonte et la dernière version correcte reste servie.
 */
function repliSeulementSansBase<T>(err: unknown, repli: T, quoi: string): T {
  const sansBase = !process.env.MONGODB_URI;
  const enBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (sansBase || enBuild) {
    console.warn(`[blog] ${quoi} : base ${sansBase ? "non configurée" : "injoignable pendant le build"}, repli utilisé`);
    return repli;
  }
  console.error(`[blog] ${quoi} :`, err);
  throw err;
}
import BlogPost, { type IBlogPost } from "@/models/BlogPost";

/** Article visible : publié ET dont la date de publication est passée (programmation). */
const visible = () => ({ isPublished: true, $or: [{ publishedAt: { $lte: new Date() } }, { publishedAt: null }] });

export type PostData = Pick<
  IBlogPost,
  "title" | "slug" | "content" | "excerpt" | "coverImage" | "coverImageAlt" | "category" | "tags" | "seo" | "jsonLd" | "publishedAt" | "updatedAt"
> & { author?: { name?: string } | null };

export async function listPosts(): Promise<PostData[]> {
  try {
    await connectDB();
    return await BlogPost.find(visible())
      .select("title slug excerpt coverImage coverImageAlt category publishedAt updatedAt author")
      .sort({ publishedAt: -1 })
      .populate("author", "name")
      .lean<PostData[]>();
  } catch (err) {
    return repliSeulementSansBase(err, [], "liste illisible");
  }
}

export const getPost = cache(async (slug: string): Promise<PostData | null> => {
  try {
    await connectDB();
    return await BlogPost.findOne({ slug, ...visible() }).populate("author", "name").lean<PostData>();
  } catch (err) {
    return repliSeulementSansBase(err, null, "article illisible");
  }
});
