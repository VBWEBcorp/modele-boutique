import { getApiKeys } from "./apikeys";
import { getNotificationEmail } from "./notify";
import { connectDB } from "./db";
import EmailLog from "@/models/EmailLog";

/**
 * Envoi d'e-mails par l'API Resend, appelée directement (un POST suffit : le
 * SDK n'apportait que des dépendances).
 *
 * Chaque tentative, réussie ou refusée, laisse une ligne dans le journal
 * (collection emaillogs, visible dans l'admin). Sans lui, un refus de Resend
 * (domaine non vérifié, expéditeur d'essai, quota) passait inaperçu : la
 * commande se terminait normalement et le client ne recevait rien.
 *
 * `sendEmail` ne lève jamais : un e-mail raté ne doit pas faire échouer une
 * commande déjà payée.
 */

const RESEND_URL = "https://api.resend.com";

export interface EmailAttachment {
  filename: string;
  /** Contenu encodé en base64. */
  content: string;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  /** Nature de l'envoi, reportée au journal (ex. « confirmation-commande »). */
  kind?: string;
  /** Référence métier (numéro de commande...). */
  reference?: string;
}

type ResendResult = { ok: true; id?: string } | { ok: false; error: string };

async function journalise(entree: {
  to: string;
  from: string;
  subject: string;
  status: "envoye" | "echec";
  error?: string;
  resendId?: string;
  kind?: string;
  reference?: string;
  html?: string;
}): Promise<void> {
  try {
    await connectDB();
    await EmailLog.create(entree);
  } catch (err) {
    console.error("[email] journalisation impossible :", err);
  }
}

async function callResend(apiKey: string, path: string, body: unknown): Promise<ResendResult> {
  try {
    const res = await fetch(`${RESEND_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) return { ok: false, error: data.message || `HTTP ${res.status}` };
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; id?: string }> {
  const keys = await getApiKeys();
  const base = { to: input.to, subject: input.subject, kind: input.kind, reference: input.reference };

  if (!keys.resendApiKey) {
    await journalise({ ...base, from: "", status: "echec", error: "Aucune clé Resend configurée." });
    return { ok: false };
  }
  if (!input.to) {
    await journalise({ ...base, from: keys.resendFromEmail, status: "echec", error: "Destinataire vide." });
    return { ok: false };
  }

  // Le domaine d'expédition ne reçoit pas de courrier : sans adresse de
  // réponse, la réponse d'un client se perdrait. Par défaut, la boîte de la boutique.
  const replyTo = input.replyTo || (await getNotificationEmail()) || undefined;

  const result = await callResend(keys.resendApiKey, "/emails", {
    from: keys.resendFromEmail,
    to: input.to,
    subject: input.subject,
    html: input.html,
    ...(replyTo ? { reply_to: replyTo } : {}),
    ...(input.attachments?.length ? { attachments: input.attachments } : {}),
  });

  if (!result.ok) {
    console.error(`[email] refusé par Resend (to=${input.to}) : ${result.error}`);
    await journalise({ ...base, from: keys.resendFromEmail, status: "echec", error: result.error, html: input.html });
    return { ok: false };
  }

  await journalise({ ...base, from: keys.resendFromEmail, status: "envoye", resendId: result.id, html: input.html });
  return { ok: true, id: result.id };
}

/**
 * Envoi de test depuis l'admin : renvoie l'erreur exacte de Resend au lieu de
 * la taire, pour qu'on puisse lire un refus (domaine, expéditeur) à l'écran.
 */
export async function sendTestEmail(to: string): Promise<{ ok: boolean; from: string; error?: string }> {
  const keys = await getApiKeys();
  if (!keys.resendApiKey) {
    return { ok: false, from: "", error: "Aucune clé Resend n'est enregistrée (Réglages, onglet Clés API)." };
  }
  const subject = "Test d'envoi depuis la boutique";
  const html = `<p>Cet e-mail de test confirme que la boutique peut écrire à <strong>${to}</strong>.</p>`;
  const result = await callResend(keys.resendApiKey, "/emails", {
    from: keys.resendFromEmail,
    to,
    subject,
    html,
  });
  await journalise({
    to,
    from: keys.resendFromEmail,
    subject,
    status: result.ok ? "envoye" : "echec",
    error: result.ok ? undefined : result.error,
    resendId: result.ok ? result.id : undefined,
    kind: "test-admin",
  });
  return result.ok ? { ok: true, from: keys.resendFromEmail } : { ok: false, from: keys.resendFromEmail, error: result.error };
}

/** Envoi en masse (100 messages par appel, limite de Resend). Ne lève jamais. */
export async function sendBatchEmails(
  messages: { to: string; subject: string; html: string }[]
): Promise<{ sent: number; failed: number }> {
  const keys = await getApiKeys();
  if (!keys.resendApiKey) return { sent: 0, failed: messages.length };

  let sent = 0;
  let failed = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100).map((m) => ({ from: keys.resendFromEmail, ...m }));
    const result = await callResend(keys.resendApiKey, "/emails/batch", chunk);
    if (result.ok) sent += chunk.length;
    else failed += chunk.length;
    // Une ligne par lot, sans le HTML : tracer chaque adresse noierait le journal.
    await journalise({
      to: `${chunk.length} destinataires`,
      from: keys.resendFromEmail,
      subject: chunk[0]?.subject || "Envoi en masse",
      status: result.ok ? "envoye" : "echec",
      error: result.ok ? undefined : result.error,
      kind: "envoi-en-masse",
    });
  }
  return { sent, failed };
}
