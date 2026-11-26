import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { sendTestEmail } from "@/lib/email";
import { getNotificationEmail } from "@/lib/notify";

/**
 * POST /api/emails/test : envoie réellement un e-mail et renvoie la réponse de
 * Resend, refus compris. C'est le seul test qui prouve qu'un CLIENT recevra
 * ses e-mails : recevoir les notifications de la boutique ne prouve rien (voir
 * lib/expediteur.ts).
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== "admin") return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const parsed = z.object({ to: z.string().trim().email("Adresse e-mail invalide") }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });

  const r = await sendTestEmail(parsed.data.to);
  if (!r.ok) {
    return NextResponse.json(
      {
        error: r.error,
        from: r.from,
        indice: r.error?.includes("your own email address")
          ? "L'expéditeur est l'adresse d'essai de Resend : elle n'écrit qu'au titulaire du compte. Vérifiez le domaine du site sur resend.com/domains puis réglez l'adresse d'expéditeur dans Réglages, onglet Clés API."
          : undefined,
      },
      { status: 502 }
    );
  }
  return NextResponse.json({ ok: true, from: r.from });
}

/** GET : adresse proposée par défaut dans le champ de test. */
export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== "admin") return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  return NextResponse.json({ to: await getNotificationEmail() });
}
