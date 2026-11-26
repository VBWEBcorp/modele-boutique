import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { contactAckEmail, contactNotificationEmail } from "@/lib/emails";
import { getNotificationEmail } from "@/lib/notify";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom").max(120),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide"),
  subject: z.string().trim().max(150).optional(),
  orderNumber: z.string().trim().max(40).optional(),
  message: z.string().trim().min(10, "Votre message est un peu court").max(5000),
  /** Pot de miel : invisible pour un humain, rempli par les robots. */
  company: z.string().max(200).optional(),
});

/**
 * POST /api/contact : message du formulaire de contact, envoyé par Resend.
 * La boutique reçoit le message (le client en adresse de réponse), le client
 * reçoit un accusé de réception. Le formulaire ne passe par aucun service tiers
 * autre que Resend.
 */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Formulaire incomplet" }, { status: 400 });
  }
  const data = parsed.data;
  // Robot : on répond comme si tout allait bien, sans rien envoyer.
  if (data.company) return NextResponse.json({ ok: true });

  const [settings, to] = await Promise.all([getSettings(), getNotificationEmail()]);
  if (!to) {
    console.error("[contact] aucune adresse de notification (Réglages > E-mail de contact)");
    return NextResponse.json({ error: "Le formulaire n'est pas encore configuré. Réessayez plus tard." }, { status: 503 });
  }

  const subject = [data.orderNumber && `Commande ${data.orderNumber}`, data.subject].filter(Boolean).join(" · ") || undefined;
  const notification = contactNotificationEmail({ shopName: settings.name, name: data.name, email: data.email, subject, message: data.message });
  const sent = await sendEmail({ to, ...notification, replyTo: data.email, kind: "contact", reference: data.orderNumber });
  if (!sent.ok) {
    return NextResponse.json({ error: "Envoi impossible pour le moment. Réessayez dans quelques minutes." }, { status: 502 });
  }

  const ack = contactAckEmail({ shopName: settings.name, name: data.name.split(" ")[0] });
  await sendEmail({ to: data.email, ...ack, kind: "contact-accuse" });

  return NextResponse.json({ ok: true });
}
