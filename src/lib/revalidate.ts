import { revalidatePath } from "next/cache";

/**
 * Rafraîchit toutes les pages de la boutique après une modification dans
 * l'admin (produit, catégorie, réglages, textes, marketing, article). Les
 * pages servies depuis le cache sont régénérées à la visite suivante : la
 * commerçante voit sa modification tout de suite.
 */
export function refreshShop(): void {
  try {
    revalidatePath("/", "layout");
  } catch (err) {
    console.error("[revalidate]", err);
  }
}
