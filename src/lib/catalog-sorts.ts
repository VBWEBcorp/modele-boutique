/** Tris du catalogue. Module séparé : il est importé par un composant client. */
export type SortKey = "nouveautes" | "prix-croissant" | "prix-decroissant" | "nom";

export const SORTS: { key: SortKey; label: string }[] = [
  { key: "nouveautes", label: "Nouveautés" },
  { key: "prix-croissant", label: "Prix croissant" },
  { key: "prix-decroissant", label: "Prix décroissant" },
  { key: "nom", label: "Nom (A à Z)" },
];
