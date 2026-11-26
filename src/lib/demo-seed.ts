import Category from "@/models/Category";
import Product from "@/models/Product";

/**
 * Catalogue de démonstration, neutre, pour voir la boutique tourner sur un
 * poste neuf. Images Unsplash (libres de droits), à remplacer par celles du
 * client.
 *
 * N'écrit QUE dans une base vide : jamais de réécriture d'un produit existant.
 */

const img = (id: string, alt: string, order = 0) => ({
  url: `https://images.unsplash.com/${id}?w=1000&h=1250&fit=crop&q=80`,
  alt,
  order,
});

const tailles = (prefix: string, values: [string, number][]) => [
  {
    name: "Taille",
    options: values.map(([value, stock]) => ({
      value,
      priceModifier: 0,
      stock,
      sku: `${prefix}-${value}`,
    })),
  },
];

export async function seedDemoCatalog(): Promise<{ categories: number; products: number }> {
  const [hauts, bas, accessoires, chaussures] = await Category.create([
    {
      name: "Hauts",
      slug: "hauts",
      description:
        "<p>T-shirts, chemises et sweats en matières naturelles, pensés pour durer. Coupes actuelles, finitions soignées et tailles du S au XL.</p>",
      seo: {
        metaTitle: "Hauts : t-shirts, chemises et sweats",
        metaDescription:
          "T-shirts et sweats en coton bio, chemises Oxford. Matières naturelles, coupes actuelles, livraison rapide.",
      },
      order: 1,
    },
    {
      name: "Bas",
      slug: "bas",
      description:
        "<p>Jeans, chinos et pantalons du quotidien. Toiles robustes, coupes ajustées sans être serrées.</p>",
      order: 2,
    },
    {
      name: "Accessoires",
      slug: "accessoires",
      description: "<p>Sacs, bonnets et petits indispensables pour compléter une tenue.</p>",
      order: 3,
    },
    {
      name: "Chaussures",
      slug: "chaussures",
      description: "<p>Sneakers en cuir et boots, des modèles sobres qui vont avec tout.</p>",
      order: 4,
    },
  ]);

  const products = [
    {
      name: "T-shirt essentiel en coton bio",
      slug: "t-shirt-essentiel-coton-bio",
      description:
        "<p>Le basique parfait. Coupe droite en coton biologique certifié GOTS, doux au toucher, respirant et durable.</p><p>Fabriqué au Portugal dans un atelier certifié. Lavable en machine à 30 °C.</p>",
      shortDescription: "T-shirt en coton bio, coupe droite : le basique indispensable.",
      price: 3500,
      compareAtPrice: 4500,
      category: hauts._id,
      images: [
        img("photo-1521572163474-6864f9cf17ab", "T-shirt blanc en coton bio posé à plat"),
        img("photo-1622445275576-721325763afe", "T-shirt blanc porté", 1),
      ],
      variants: tailles("TSH", [["S", 15], ["M", 25], ["L", 20], ["XL", 10]]),
      stock: 70,
      sku: "TSH-ESS",
      brand: "Ma Boutique",
      weight: 180,
      tags: ["coton bio", "basique"],
      isFeatured: true,
    },
    {
      name: "Chemise Oxford coupe ajustée",
      slug: "chemise-oxford-coupe-ajustee",
      description:
        "<p>Chemise Oxford en coton brossé, col boutonné. Coupe ajustée moderne, parfaite du bureau au week-end.</p>",
      shortDescription: "Chemise Oxford en coton brossé, col boutonné.",
      price: 6900,
      category: hauts._id,
      images: [img("photo-1596755094514-f87e34085b2c", "Chemise Oxford bleu ciel")],
      variants: tailles("CHM", [["S", 8], ["M", 12], ["L", 10]]),
      stock: 30,
      sku: "CHM-OXF",
      weight: 250,
      tags: ["chemise", "oxford"],
      isFeatured: true,
    },
    {
      name: "Sweat ras du cou en coton bio",
      slug: "sweat-ras-du-cou-coton-bio",
      description:
        "<p>Sweat ras du cou en molleton de coton bio, intérieur gratté. Bords côtes aux poignets et à la taille, coupe droite et confortable.</p>",
      shortDescription: "Sweat en molleton de coton bio, doux et chaud.",
      price: 7900,
      compareAtPrice: 9900,
      category: hauts._id,
      images: [img("photo-1620799140408-edc6dcb6d633", "Sweat blanc ras du cou posé à plat")],
      variants: tailles("SWT", [["S", 8], ["M", 12], ["L", 10]]),
      stock: 30,
      sku: "SWT-BIO",
      weight: 450,
      tags: ["sweat", "coton bio"],
      isFeatured: true,
    },
    {
      name: "Jean slim stretch indigo",
      slug: "jean-slim-stretch-indigo",
      description:
        "<p>Jean slim en denim stretch japonais. Coupe ajustée sans comprimer, teinture indigo qui se patine avec le temps.</p>",
      shortDescription: "Jean slim en denim stretch japonais, teinture indigo.",
      price: 8900,
      category: bas._id,
      images: [img("photo-1542272604-787c3835535d", "Jean slim indigo plié")],
      variants: tailles("JNS", [["38", 10], ["40", 15], ["42", 12], ["44", 8]]),
      stock: 45,
      sku: "JNS-SLM",
      weight: 600,
      tags: ["jean", "denim"],
      isFeatured: true,
    },
    {
      name: "Pantalon chino coupe droite",
      slug: "pantalon-chino-coupe-droite",
      description:
        "<p>Chino en twill de coton légèrement stretch. Coupe droite confortable, polyvalent du bureau au week-end.</p>",
      shortDescription: "Chino en twill de coton, coupe droite polyvalente.",
      price: 5900,
      category: bas._id,
      images: [img("photo-1624378439575-d8705ad7ae80", "Pantalon chino plié")],
      variants: tailles("CHN", [["40", 14], ["42", 16], ["44", 10]]),
      stock: 40,
      sku: "CHN-DRT",
      weight: 450,
      tags: ["chino"],
    },
    {
      name: "Sac cabas en toile épaisse",
      slug: "sac-cabas-toile-epaisse",
      description:
        "<p>Cabas en toile de coton épaisse, anses renforcées et poche intérieure zippée. Grand format pour le quotidien.</p>",
      shortDescription: "Cabas en toile épaisse, poche intérieure zippée.",
      price: 4500,
      category: accessoires._id,
      images: [img("photo-1594223274512-ad4803739b7c", "Sac cabas en toile")],
      stock: 30,
      sku: "BAG-CAB",
      weight: 300,
      tags: ["sac"],
    },
    {
      name: "Bonnet côtelé en mérinos",
      slug: "bonnet-cotele-merinos",
      description:
        "<p>Bonnet en laine mérinos côtelée. Doux, chaud et sans démangeaisons. Taille unique.</p>",
      shortDescription: "Bonnet en laine mérinos, doux et chaud.",
      price: 2900,
      category: accessoires._id,
      images: [img("photo-1576871337632-b9aef4c17ab9", "Bonnet côtelé en mérinos")],
      stock: 4,
      sku: "BNT-MER",
      weight: 80,
      tags: ["bonnet", "hiver"],
    },
    {
      name: "Sneakers minimalistes en cuir",
      slug: "sneakers-minimalistes-cuir",
      description:
        "<p>Sneakers en cuir pleine fleur au design épuré. Semelle en caoutchouc naturel cousue.</p>",
      shortDescription: "Sneakers en cuir pleine fleur, design épuré.",
      price: 13900,
      category: chaussures._id,
      images: [
        img("photo-1549298916-b41d501d3772", "Sneakers blanches en cuir"),
        img("photo-1595950653106-6c9ebd614d3a", "Sneakers vues de profil", 1),
      ],
      variants: [
        {
          name: "Pointure",
          options: ["40", "41", "42", "43", "44"].map((value, i) => ({
            value,
            priceModifier: 0,
            stock: [6, 8, 10, 0, 5][i],
            sku: `SNK-${value}`,
          })),
        },
      ],
      stock: 29,
      sku: "SNK-MIN",
      weight: 700,
      tags: ["sneakers", "cuir"],
      isFeatured: true,
    },
  ];

  await Product.insertMany(products.map((p) => ({ isActive: true, ...p })));
  return { categories: 4, products: products.length };
}

/** Remplit une base locale vide au premier démarrage. Ne lève jamais. */
export async function ensureDemoCatalog(): Promise<void> {
  try {
    if ((await Product.estimatedDocumentCount()) > 0) return;
    if ((await Category.estimatedDocumentCount()) > 0) return;
    const r = await seedDemoCatalog();
    console.log(`[demo] Catalogue de démonstration créé : ${r.products} produits.`);
  } catch (err) {
    console.error("[demo] Catalogue de démonstration impossible :", err);
  }
}
