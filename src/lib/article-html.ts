import { generateSlug, stripHtml } from "./utils";

/**
 * Préparation du HTML d'un article (blog, pages riches) avant affichage.
 *
 * Deux exigences tenues pour TOUS les articles, quelle que soit leur source
 * (éditeur de l'admin ou PHARE) :
 * 1. Les tableaux sont de vrais tableaux lisibles : enveloppés pour défiler
 *    horizontalement sur mobile, stylés par globals.css.
 * 2. Le sommaire est cliquable et chaque entrée mène au bon titre. Les titres
 *    reçoivent un id stable ; un sommaire déjà écrit dans l'article est relié
 *    à ces ids. Une entrée qu'on ne sait pas relier avec certitude reste en
 *    texte : un lien qui mène au mauvais endroit est pire qu'aucun lien.
 */

export interface TocEntry {
  id: string;
  text: string;
  level: 2 | 3;
}

const HEADING = /<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;
const TOC_TITLE = /^(sommaire|table des mati[eè]res|au sommaire|dans cet article)\b/i;

/** Texte comparable : sans balises, accents, numérotation (« 1. », « 2) ») ni ponctuation finale. */
export function normalizeHeading(s: string): string {
  return stripHtml(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^\s*(\d+|[ivx]+)\s*[.)\-:]\s*/i, "")
    .replace(/[\s.:;!?\u2026]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function prepareArticleHtml(html: string): { html: string; toc: TocEntry[]; hasInlineToc: boolean } {
  const used = new Set<string>();
  const toc: TocEntry[] = [];

  // 1. Un id sur chaque h2/h3 (celui d'origine s'il existe).
  let out = html.replace(HEADING, (match, level: string, attrs = "", inner: string) => {
    const text = stripHtml(inner);
    if (!text) return match;
    const existing = attrs.match(/\sid=["']([^"']+)["']/i)?.[1];
    let id = existing || generateSlug(normalizeHeading(inner)) || "section";
    if (!existing) {
      const base = id;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    }
    used.add(id);
    if (!TOC_TITLE.test(text)) toc.push({ id, text, level: Number(level) as 2 | 3 });
    return existing ? match : `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });

  // 2. Sommaire écrit dans l'article : on relie ses entrées aux titres.
  const byNorm = new Map<string, string[]>();
  for (const t of toc) {
    const key = normalizeHeading(t.text);
    byNorm.set(key, [...(byNorm.get(key) || []), t.id]);
  }
  const resolve = (entry: string): string | null => {
    const full = normalizeHeading(entry);
    const beforeColon = normalizeHeading(entry.split(/\s:\s|:\s/)[0]);
    for (const key of [full, beforeColon]) {
      const ids = byNorm.get(key);
      if (ids && ids.length === 1) return ids[0]; // un seul titre possible : lien sûr
    }
    return null;
  };

  let hasInlineToc = false;
  out = out.replace(
    /(<h[2-4][^>]*>\s*(?:<[^>]+>\s*)*(?:sommaire|table des mati[eè]res|au sommaire|dans cet article)[\s\S]*?<\/h[2-4]>\s*)(<(ul|ol)[^>]*>[\s\S]*?<\/\3>)/i,
    (_m, heading: string, list: string) => {
      hasInlineToc = true;
      const linked = list.replace(/<li([^>]*)>([\s\S]*?)<\/li>/gi, (li, liAttrs: string, content: string) => {
        const anchor = content.match(/<a[^>]*href=["']#([^"']*)["'][^>]*>([\s\S]*?)<\/a>/i);
        if (anchor && used.has(anchor[1])) return li; // lien déjà juste
        const id = resolve(anchor ? anchor[2] : content);
        if (!id) return anchor ? `<li${liAttrs}>${stripHtml(anchor[2])}</li>` : li;
        const label = anchor ? anchor[2] : content;
        return `<li${liAttrs}><a href="#${id}">${label}</a></li>`;
      });
      return `${heading}<nav class="toc" aria-label="Sommaire">${linked}</nav>`;
    }
  );

  // 3. Tableaux : enveloppe défilante (une seule fois).
  out = out.replace(/(<div class="table-wrap">\s*)?<table([\s\S]*?)<\/table>/gi, (m, wrapped) =>
    wrapped ? m : `<div class="table-wrap">${m}</div>`
  );

  return { html: out, toc, hasInlineToc };
}
