import { escapeHtml as esc } from "./utils";

/**
 * Charte commune des e-mails : neutre (noir, gris, blanc), comme le site.
 * Styles en ligne pour Gmail, Outlook et Apple Mail ; `color-scheme: light`
 * évite l'inversion automatique du mode sombre qui rendait des textes illisibles.
 *
 * Pour habiller les e-mails d'un client, changer EMAIL_COLORS suffit.
 */
export const EMAIL_COLORS = {
  accent: "#111827",
  accentText: "#ffffff",
  page: "#f3f4f6",
  card: "#ffffff",
  ink: "#111827",
  body: "#4b5563",
  muted: "#9ca3af",
  border: "#e5e7eb",
  soft: "#f9fafb",
};

const C = EMAIL_COLORS;
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export { esc };

export function emailHeading(html: string): string {
  return `<h1 style="font-family:${SANS}; font-size:24px; line-height:1.3; font-weight:700; color:${C.ink}; margin:0 0 16px;">${html}</h1>`;
}

export function emailParagraph(html: string): string {
  return `<p style="font-family:${SANS}; font-size:15px; line-height:1.7; color:${C.body}; margin:0 0 16px;">${html}</p>`;
}

export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td style="background:${C.accent}; border-radius:12px;">
    <a href="${esc(href)}" style="display:inline-block; padding:14px 28px; font-family:${SANS}; font-size:14px; font-weight:600; color:${C.accentText}; text-decoration:none;">${label}</a>
  </td></tr></table>`;
}

export function emailInfoBox(innerHtml: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 16px;">
    <tr><td style="background:${C.soft}; border:1px solid ${C.border}; border-radius:12px; padding:16px 18px; font-family:${SANS}; font-size:14px; line-height:1.7; color:${C.body};">${innerHtml}</td></tr>
  </table>`;
}

export function emailDivider(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid ${C.border}; font-size:0; line-height:0; height:16px;">&nbsp;</td></tr></table>`;
}

/** Tableau d'articles + totaux, partagé par la confirmation client et la notification boutique. */
export function emailOrderTable(input: {
  items: { name: string; variant?: string; quantity: number; total: string }[];
  rows: { label: string; value: string; strong?: boolean }[];
}): string {
  const items = input.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0; border-bottom:1px solid ${C.border}; font-family:${SANS}; font-size:14px; color:${C.ink};">${esc(i.name)}${
          i.variant ? `<br><span style="font-size:12px; color:${C.muted};">${esc(i.variant)}</span>` : ""
        }</td>
        <td style="padding:10px 0; border-bottom:1px solid ${C.border}; font-family:${SANS}; font-size:14px; color:${C.body}; text-align:center; width:48px;">${i.quantity}</td>
        <td style="padding:10px 0; border-bottom:1px solid ${C.border}; font-family:${SANS}; font-size:14px; color:${C.ink}; text-align:right; width:96px; font-weight:600;">${i.total}</td>
      </tr>`
    )
    .join("");
  const rows = input.rows
    .map(
      (r) => `<tr>
        <td style="padding:6px 0; font-family:${SANS}; font-size:14px; color:${r.strong ? C.ink : C.muted}; font-weight:${r.strong ? 700 : 400};">${r.label}</td>
        <td style="padding:6px 0; font-family:${SANS}; font-size:14px; text-align:right; color:${C.ink}; font-weight:${r.strong ? 700 : 400};">${r.value}</td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 12px;">${items}</table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">${rows}</table>`;
}

export function emailShell({
  shopName,
  title,
  preheader,
  content,
  footer,
}: {
  shopName: string;
  title: string;
  preheader?: string;
  content: string;
  footer?: string;
}): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${esc(title)}</title>
<style>
  body { margin:0; padding:0; width:100% !important; background:${C.page}; }
  @media only screen and (max-width:620px) { .pad { padding:28px 20px !important; } }
</style>
</head>
<body style="margin:0; padding:0; background:${C.page};">
  <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">${esc(preheader || "")}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
    <tr><td align="center" style="padding:32px 16px 40px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px; max-width:600px;">
        <tr><td align="center" style="padding:0 0 20px; font-family:${SANS}; font-size:16px; font-weight:700; color:${C.ink};">${esc(shopName)}</td></tr>
        <tr><td class="pad" style="background:${C.card}; border:1px solid ${C.border}; border-radius:16px; padding:40px;">${content}</td></tr>
        <tr><td align="center" style="padding:24px 16px 0; font-family:${SANS}; font-size:12px; line-height:1.6; color:${C.muted};">
          ${footer ? `${footer}<br>` : ""}© ${new Date().getFullYear()} ${esc(shopName)}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
