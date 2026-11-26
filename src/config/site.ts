/**
 * Configuration de la boutique : LE fichier à modifier en premier pour un
 * nouveau site.
 *
 * Ces valeurs sont les valeurs par défaut. Tout ce que la commerçante règle
 * ensuite dans Admin > Réglages (nom, coordonnées, frais de port, TVA...) est
 * stocké en base et prend le dessus, sans redéploiement. Un site sans base
 * reste donc entièrement lisible avec ce qui est écrit ici.
 *
 * Les montants sont en centimes, comme partout dans le code.
 */
export const siteConfig = {
  name: "Ma Boutique",
  /** Accroche courte, reprise dans le titre de l'accueil et les e-mails. */
  tagline: "Des produits choisis avec soin",
  /** Description par défaut (meta description de l'accueil, 155 caractères max). */
  description:
    "Une sélection de produits de qualité, expédiés rapidement. Paiement sécurisé, retours simples et service client à l'écoute.",

  locale: "fr_FR",
  lang: "fr",
  currency: "EUR",
  /** Pays de vente principal (livraison, données structurées). */
  country: "FR",

  contact: {
    email: "",
    phone: "",
    street: "",
    zip: "",
    city: "",
  },

  /** Profils officiels : alimentent le pied de page et le `sameAs` du JSON-LD. */
  social: {
    instagram: "",
    facebook: "",
    tiktok: "",
    youtube: "",
    pinterest: "",
    linkedin: "",
  },

  /** Valeurs par défaut des frais de port (surchargées par Admin > Réglages). */
  shipping: {
    /** Pays proposés à la livraison (code ISO à 2 lettres). */
    countries: [{ code: "FR", name: "France" }] as { code: string; name: string }[],
    homeRate: 490,
    homeFreeThreshold: 5000,
    pickupRate: 390,
    pickupFreeThreshold: 5000,
    /** Délai de préparation, en jours ouvrés (données structurées Google). */
    handlingDays: [0, 1] as [number, number],
    /** Délai d'acheminement, en jours ouvrés. */
    transitDays: [2, 4] as [number, number],
  },

  /** Politique de retour, affichée sur les fiches et déclarée à Google. */
  returns: {
    days: 14,
    /** true : retour offert ; false : à la charge du client. */
    free: false,
  },

  tax: {
    rate: 20,
    pricesIncludeTax: true,
  },

  /** Image de partage par défaut (1200 x 630), dans public/. */
  ogImage: "/og.png",

  /** Modules activables. Désactiver retire le lien du menu et la page du sitemap. */
  features: {
    blog: true,
    reviews: true,
    wishlist: true,
    /** Création de compte proposée au moment de payer (jamais obligatoire). */
    accountOnCheckout: true,
  },

  /**
   * Menu principal. Les catégories actives sont ajoutées automatiquement
   * après « Boutique ».
   */
  nav: [
    { href: "/boutique", label: "Boutique" },
    { href: "/blog", label: "Blog" },
    { href: "/contact", label: "Contact" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;
