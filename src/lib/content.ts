import { cache } from "react";
import { connectDB } from "./db";
import Content from "@/models/Content";

export type ContentMap = Record<string, string>;

/**
 * Textes éditables depuis Admin > Contenu. Le code garde toujours le texte
 * par défaut (`c(map, clé, défaut)`) : la base ne stocke que les écarts, un
 * site sans base reste lisible, et vider un champ rend le texte d'origine.
 */
const loadAll = cache(async (): Promise<ContentMap> => {
  try {
    await connectDB();
    const docs = await Content.find({}, { key: 1, value: 1 }).lean();
    const map: ContentMap = {};
    for (const d of docs) if (d.value) map[d.key] = d.value;
    return map;
  } catch (err) {
    console.error("[content] lecture impossible, textes par défaut :", err);
    return {};
  }
});

/** Les blocs demandés (une seule lecture de la collection par requête). */
export async function getContents(keys: string[]): Promise<ContentMap> {
  const all = await loadAll();
  return Object.fromEntries(keys.filter((k) => all[k]).map((k) => [k, all[k]]));
}

/** Valeur d'un bloc, ou le texte par défaut si le champ est vide. */
export function c(map: ContentMap, key: string, fallback: string): string {
  const v = map[key];
  return v && v.trim().length > 0 ? v : fallback;
}
