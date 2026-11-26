import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { invalidateApiKeysCache, isMasked, maskSecret, SECRET_KEY_FIELDS } from "@/lib/apikeys";
import { refreshShop } from "@/lib/revalidate";
import { getSettings, invalidateSettingsCache } from "@/lib/settings";
import SiteSettings from "@/models/SiteSettings";

export const dynamic = "force-dynamic";

function flatten(obj: Record<string, unknown>, prefix = ""): [string, unknown][] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype
      ? flatten(v as Record<string, unknown>, path)
      : [[path, v] as [string, unknown]];
  });
}

/**
 * GET /api/settings
 * - visiteur : réglages publics uniquement (nom, livraison, TVA...), jamais de clé ;
 * - admin : le document complet, clés secrètes MASQUÉES (« •••• 1234 »).
 *
 * Avant ce découpage, la route publique renvoyait tout le document, clé
 * secrète Stripe et clé Resend comprises, à quiconque l'appelait.
 */
export async function GET() {
  try {
    const session = await auth();
    if (session?.user.role !== "admin") {
      const s = await getSettings();
      return NextResponse.json({
        name: s.name,
        description: s.description,
        shipping: {
          homeRate: s.shipping.homeRate,
          homeFreeThreshold: s.shipping.homeFreeThreshold,
          pickupRate: s.shipping.pickupRate,
          pickupFreeThreshold: s.shipping.pickupFreeThreshold,
          homeEnabled: s.shipping.homeEnabled,
          pickupEnabled: s.shipping.pickupEnabled,
        },
        tax: s.tax,
        returns: s.returns,
      });
    }

    await connectDB();
    const doc = (await SiteSettings.findOne().lean()) ?? (await SiteSettings.create({})).toObject();
    const apiKeys = { ...(doc.apiKeys || {}) } as Record<string, string | undefined>;
    for (const field of SECRET_KEY_FIELDS) apiKeys[field] = maskSecret(apiKeys[field]);
    // `effective` : ce que le site applique réellement (config du dépôt + base),
    // pour que l'admin n'affiche jamais un champ vide qui ne correspond à rien.
    return NextResponse.json({ ...doc, apiKeys, effective: await getSettings() });
  } catch (error) {
    console.error("GET /api/settings :", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST /api/settings (admin)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();
    // Champs gérés par le serveur, jamais par le formulaire.
    delete body._id;
    delete body.createdAt;
    delete body.updatedAt;
    delete body.__v;

    const settings = (await SiteSettings.findOne()) ?? new SiteSettings({});
    const currentKeys = (settings.toObject().apiKeys || {}) as Record<string, string | undefined>;

    // Une clé renvoyée masquée (« •••• 1234 ») signifie « inchangée ». On
    // reconnaît aussi un masque dont les points ont été abîmés en route (même
    // fin que la clé actuelle, précédée de caractères non imprimables).
    if (body.apiKeys && typeof body.apiKeys === "object") {
      for (const [k, v] of Object.entries(body.apiKeys)) {
        const current = currentKeys[k];
        const looksMasked =
          typeof v === "string" && !!current && /^[^\x21-\x7e]+\s\S{1,4}$/.test(v) && v.endsWith(current.slice(-4));
        if (isMasked(v) || looksMasked) body.apiKeys[k] = current;
      }
    }

    // Fusion champ par champ (« shipping.homeRate ») : un envoi partiel ne doit
    // jamais effacer les champs voisins (une clé API, un tarif...).
    for (const [path, value] of flatten(body)) settings.set(path, value);
    await settings.save();

    invalidateApiKeysCache();
    invalidateSettingsCache();
    refreshShop();

    const saved = settings.toObject();
    const apiKeys = { ...(saved.apiKeys || {}) } as Record<string, string | undefined>;
    for (const field of SECRET_KEY_FIELDS) apiKeys[field] = maskSecret(apiKeys[field]);
    return NextResponse.json({ ...saved, apiKeys });
  } catch (error) {
    console.error("POST /api/settings :", error);
    return NextResponse.json({ error: "Enregistrement impossible" }, { status: 500 });
  }
}
