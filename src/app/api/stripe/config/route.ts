import { NextResponse } from "next/server";
import { getApiKeys } from "@/lib/apikeys";

export const dynamic = "force-dynamic";

/**
 * Clé PUBLIQUE Stripe pour le navigateur. Elle vient des mêmes réglages que la
 * clé secrète du serveur : les deux désignent toujours le même compte et le
 * même mode, et une correction dans l'admin s'applique sans redéployer.
 */
export async function GET() {
  try {
    const keys = await getApiKeys();
    return NextResponse.json({ publishableKey: keys.stripePublishableKey || null });
  } catch {
    return NextResponse.json({ publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || null });
  }
}
