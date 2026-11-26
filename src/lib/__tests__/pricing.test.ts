import { describe, expect, it } from "vitest";
import {
  clampQuantity,
  computeTotals,
  priceRange,
  promoDiscount,
  remainingForFreeShipping,
  resolveVariant,
  shippingCost,
  totalStock,
  variantKey,
  variantLabel,
} from "@/lib/pricing";

const tshirt = {
  price: 3500,
  stock: 0,
  sku: "TSH",
  variants: [
    {
      name: "Taille",
      options: [
        { value: "M", priceModifier: 0, stock: 5, sku: "TSH-M" },
        { value: "XXL", priceModifier: 300, stock: 0, sku: "TSH-XXL" },
      ],
    },
  ],
};

describe("resolveVariant", () => {
  it("prend le prix de base et le stock produit sans variante", () => {
    const r = resolveVariant({ price: 2900, stock: 4 });
    expect(r).toEqual({ ok: true, selections: [], unitPrice: 2900, available: 4, sku: undefined });
  });

  it("ajoute le supplément de l'option choisie", () => {
    const r = resolveVariant(tshirt, [{ name: "Taille", value: "XXL" }]);
    expect(r.ok && r.unitPrice).toBe(3800);
    expect(r.ok && r.available).toBe(0);
    expect(r.ok && r.sku).toBe("TSH-XXL");
  });

  it("refuse une dimension non choisie", () => {
    const r = resolveVariant(tshirt, []);
    expect(r.ok).toBe(false);
  });

  it("refuse une option inventée par le navigateur", () => {
    const r = resolveVariant(tshirt, [{ name: "Taille", value: "XS" }]);
    expect(r.ok).toBe(false);
  });

  it("prend le plus petit stock quand plusieurs dimensions sont choisies", () => {
    const r = resolveVariant(
      {
        price: 1000,
        stock: 99,
        variants: [
          { name: "Taille", options: [{ value: "M", stock: 8, priceModifier: 100 }] },
          { name: "Couleur", options: [{ value: "Noir", stock: 2, priceModifier: 50 }] },
        ],
      },
      [
        { name: "Couleur", value: "Noir" },
        { name: "Taille", value: "M" },
      ]
    );
    expect(r.ok && r.available).toBe(2);
    expect(r.ok && r.unitPrice).toBe(1150);
  });
});

describe("variantes : clés et libellés", () => {
  it("donne la même clé quel que soit l'ordre", () => {
    expect(variantKey([{ name: "Taille", value: "M" }, { name: "Couleur", value: "Noir" }])).toBe(
      variantKey([{ name: "Couleur", value: "Noir" }, { name: "Taille", value: "M" }])
    );
  });
  it("produit un libellé lisible", () => {
    expect(variantLabel([{ name: "Taille", value: "M" }])).toBe("Taille : M");
  });
  it("calcule stock total et fourchette de prix", () => {
    expect(totalStock(tshirt)).toBe(5);
    expect(priceRange(tshirt)).toEqual({ min: 3500, max: 3800 });
  });
});

describe("clampQuantity", () => {
  it.each([
    [0, 1],
    [-4, 1],
    ["3", 3],
    [2.7, 2],
    [500, 99],
    ["abc", 1],
  ])("%s devient %s", (input, expected) => {
    expect(clampQuantity(input)).toBe(expected);
  });
});

describe("livraison", () => {
  const rules = { homeRate: 490, homeFreeThreshold: 5000, pickupRate: 390, pickupFreeThreshold: 0 };
  it("applique le tarif sous le seuil", () => expect(shippingCost(rules, "home", 4999)).toBe(490));
  it("offre la livraison au seuil", () => expect(shippingCost(rules, "home", 5000)).toBe(0));
  it("un seuil à 0 ne rend jamais la livraison gratuite", () =>
    expect(shippingCost(rules, "pickup", 100000)).toBe(390));
  it("un code livraison offerte gagne toujours", () => expect(shippingCost(rules, "home", 10, true)).toBe(0));
  it("calcule le reste à ajouter", () => {
    expect(remainingForFreeShipping(5000, 3200)).toBe(1800);
    expect(remainingForFreeShipping(5000, 6000)).toBe(0);
    expect(remainingForFreeShipping(0, 10)).toBe(0);
  });
});

describe("promoDiscount", () => {
  it("arrondit un pourcentage au centime", () =>
    expect(promoDiscount({ type: "percentage", value: 15 }, 3333)).toBe(500));
  it("ne dépasse jamais le sous-total", () =>
    expect(promoDiscount({ type: "fixed", value: 9000 }, 4000)).toBe(4000));
  it("plafonne un pourcentage aberrant", () =>
    expect(promoDiscount({ type: "percentage", value: 250 }, 4000)).toBe(4000));
  it("ne retire rien pour la livraison offerte", () =>
    expect(promoDiscount({ type: "free_shipping", value: 0 }, 4000)).toBe(0));
});

describe("computeTotals", () => {
  it("prix TTC : la TVA est extraite, le total ne bouge pas", () => {
    const t = computeTotals({ subtotal: 10000, discount: 1000, shipping: 490, tax: { rate: 20, pricesIncludeTax: true } });
    expect(t.total).toBe(9490);
    expect(t.tax).toBe(1582);
  });
  it("prix HT : la TVA s'ajoute", () => {
    const t = computeTotals({ subtotal: 10000, discount: 0, shipping: 0, tax: { rate: 20, pricesIncludeTax: false } });
    expect(t.tax).toBe(2000);
    expect(t.total).toBe(12000);
  });
  it("une remise supérieure au sous-total est ramenée au sous-total", () => {
    const t = computeTotals({ subtotal: 2000, discount: 5000, shipping: 490, tax: { rate: 20, pricesIncludeTax: true } });
    expect(t.discount).toBe(2000);
    expect(t.total).toBe(490);
  });
});
