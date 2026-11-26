import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteSettings extends Document {
  shopName: string;
  shopLogo?: string;
  shopDescription?: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  currency: string;
  shipping: {
    defaultWeight?: number;
    homeDeliveryEnabled?: boolean;
    mondialRelayEnabled?: boolean;
    homeRate?: number; // centimes
    pickupRate?: number; // centimes
    homeFreeThreshold?: number; // centimes
    pickupFreeThreshold?: number; // centimes
  };
  tax: {
    rate?: number; // pourcentage (ex: 20 pour 20%)
    pricesIncludeTax?: boolean; // true = prix produits TTC, false = HT
    label?: string; // ex: "TVA"
  };
  invoice: {
    enabled?: boolean;
    prefix?: string; // ex: "FAC-"
    nextNumber?: number; // numéro séquentiel
    legalMention?: string; // mention légale en bas de facture
    iban?: string;
    bic?: string;
    bankName?: string;
  };
  analytics: {
    googleAnalyticsId?: string; // ex: G-XXXXXXX
    plausibleDomain?: string; // ex: maboutique.fr
    metaPixelId?: string;
    customHeadScript?: string; // HTML libre injecté dans <head>
  };
  returns: {
    days?: number; // délai de rétractation / retour, en jours
    free?: boolean; // retour offert au client
  };
  seo: {
    googleSiteVerification?: string; // contenu de la balise Search Console
  };
  social: {
    facebook?: string;
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    pinterest?: string;
    linkedin?: string;
  };
  legal: {
    siret?: string;
    tva?: string;
    rcs?: string;
    capital?: string;
    legalForm?: string; // SARL, SAS, etc.
  };
  // API Keys (configurables depuis l'admin)
  apiKeys: {
    stripeSecretKey?: string;
    stripePublishableKey?: string;
    stripeWebhookSecret?: string;
    sendcloudPublicKey?: string;
    sendcloudSecretKey?: string;
    resendApiKey?: string;
    resendFromEmail?: string;
    resendWebhookSecret?: string;
    mondialRelayBrandCode?: string;
  };
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    shopName: { type: String, default: "" },
    shopLogo: { type: String },
    shopDescription: { type: String },
    contactEmail: { type: String, default: "" },
    contactPhone: { type: String },
    address: { type: String },
    currency: { type: String, default: "EUR" },
    shipping: {
      defaultWeight: { type: Number, default: 500 },
      homeDeliveryEnabled: { type: Boolean, default: true },
      mondialRelayEnabled: { type: Boolean, default: false },
      // Pas de valeur par défaut ici : elles viennent de src/config/site.ts,
      // sinon le premier enregistrement des réglages les figerait en base.
      homeRate: { type: Number, min: 0 },
      pickupRate: { type: Number, min: 0 },
      homeFreeThreshold: { type: Number, min: 0 },
      pickupFreeThreshold: { type: Number, min: 0 },
    },
    tax: {
      rate: { type: Number, min: 0 },
      pricesIncludeTax: { type: Boolean },
      label: { type: String },
    },
    invoice: {
      enabled: { type: Boolean, default: true },
      prefix: { type: String, default: "FAC-" },
      nextNumber: { type: Number, default: 1 },
      // Vide par défaut : « TVA non applicable » ne vaut que pour une micro-entreprise.
      legalMention: { type: String, default: "" },
      iban: { type: String },
      bic: { type: String },
      bankName: { type: String },
    },
    analytics: {
      googleAnalyticsId: { type: String },
      plausibleDomain: { type: String },
      metaPixelId: { type: String },
      customHeadScript: { type: String },
    },
    returns: {
      days: { type: Number, min: 14 },
      free: { type: Boolean },
    },
    seo: {
      googleSiteVerification: { type: String, trim: true },
    },
    social: {
      facebook: { type: String },
      instagram: { type: String },
      tiktok: { type: String },
      youtube: { type: String },
      pinterest: { type: String },
      linkedin: { type: String },
    },
    legal: {
      siret: { type: String },
      tva: { type: String },
      rcs: { type: String },
      capital: { type: String },
      legalForm: { type: String },
    },
    apiKeys: {
      stripeSecretKey: { type: String },
      stripePublishableKey: { type: String },
      stripeWebhookSecret: { type: String },
      sendcloudPublicKey: { type: String },
      sendcloudSecretKey: { type: String },
      resendApiKey: { type: String },
      resendFromEmail: { type: String },
      resendWebhookSecret: { type: String },
      mondialRelayBrandCode: { type: String },
    },
  },
  { timestamps: true }
);

const SiteSettings: Model<ISiteSettings> =
  mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);

export default SiteSettings;
