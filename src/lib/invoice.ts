import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { IOrder } from "@/models/Order";
import type { ISiteSettings } from "@/models/SiteSettings";
import { formatPrice } from "./utils";

/**
 * Facture PDF (A4), générée avec pdf-lib : quelques kilo-octets de code au
 * lieu des 64 paquets de @react-pdf/renderer.
 *
 * Mentions obligatoires en France : numéro unique et chronologique, date,
 * identité du vendeur (forme, capital, SIRET, RCS, TVA intracommunautaire),
 * identité de l'acheteur, détail des articles, taux et montant de TVA,
 * totaux HT et TTC.
 */

const INK = rgb(0.1, 0.1, 0.1);
const MUTED = rgb(0.45, 0.45, 0.45);
const LINE = rgb(0.9, 0.9, 0.9);
const SOFT = rgb(0.98, 0.98, 0.98);

/** Les polices standard PDF ne connaissent que le jeu WinAnsi : on remplace le reste. */
function clean(text: string): string {
  return text
    .replace(/[\u202f\u00a0\u2009]/g, " ")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\x20-\x7e\u00a0-\u00ff\u20ac\u0152\u0153\u2026]/g, "");
}

const money = (cents: number) => clean(formatPrice(cents));
const day = (d: Date | string) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });

async function loadLogo(pdf: PDFDocument, url?: string): Promise<PDFImage | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    const type = res.headers.get("content-type") || "";
    if (type.includes("png") || url.toLowerCase().endsWith(".png")) return await pdf.embedPng(bytes);
    if (type.includes("jpeg") || type.includes("jpg") || /\.jpe?g$/i.test(url)) return await pdf.embedJpg(bytes);
  } catch {
    // logo illisible : la facture reste valable sans
  }
  return null;
}

export async function renderInvoice(order: IOrder, settings: Partial<ISiteSettings>): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const shop = settings.shopName || "Boutique";
  pdf.setTitle(`Facture ${order.invoiceNumber || order.orderNumber}`);
  pdf.setAuthor(shop);
  pdf.setCreator(shop);

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const M = 42;

  const text = (p: PDFPage, s: string, x: number, y: number, opts: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; align?: "left" | "right" } = {}) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? 9.5;
    const value = clean(s);
    const dx = opts.align === "right" ? font.widthOfTextAtSize(value, size) : 0;
    p.drawText(value, { x: x - dx, y, size, font, color: opts.color ?? INK });
  };

  // ── En-tête ──
  let y = height - M;
  const logo = await loadLogo(pdf, settings.shopLogo);
  if (logo) {
    const scale = Math.min(60 / logo.height, 140 / logo.width);
    page.drawImage(logo, { x: M, y: y - logo.height * scale, width: logo.width * scale, height: logo.height * scale });
    y -= logo.height * scale + 10;
  }
  text(page, shop, M, y - 12, { size: 15, font: bold });
  let yl = y - 28;
  for (const line of [settings.address, settings.contactEmail, settings.contactPhone].filter(Boolean) as string[]) {
    text(page, line, M, yl, { color: MUTED });
    yl -= 12;
  }

  text(page, "FACTURE", width - M, height - M - 18, { size: 20, font: bold, align: "right" });
  text(page, `N° ${order.invoiceNumber || order.orderNumber}`, width - M, height - M - 36, { align: "right" });
  text(page, `Date : ${day(order.invoiceIssuedAt || order.paidAt || order.createdAt)}`, width - M, height - M - 49, { align: "right", color: MUTED });
  text(page, `Commande : ${order.orderNumber}`, width - M, height - M - 62, { align: "right", color: MUTED });

  // ── Parties ──
  y = Math.min(yl, height - M - 80) - 18;
  const boxW = (width - 2 * M - 16) / 2;
  const boxH = 92;
  const legal = settings.legal || {};
  const seller = [
    settings.address,
    legal.legalForm ? `${legal.legalForm}${legal.capital ? ` au capital de ${legal.capital}` : ""}` : "",
    legal.siret ? `SIRET : ${legal.siret}` : "",
    legal.rcs || "",
    legal.tva ? `TVA intracom. : ${legal.tva}` : "",
  ].filter(Boolean) as string[];
  const b = order.billingAddress;
  const buyer = [b.street, `${b.zip} ${b.city}`, b.country, order.email].filter(Boolean);

  for (const [i, [label, name, lines]] of ([["ÉMETTEUR", shop, seller], ["FACTURÉ À", b.name, buyer]] as const).entries()) {
    const x = M + i * (boxW + 16);
    page.drawRectangle({ x, y: y - boxH, width: boxW, height: boxH, color: SOFT });
    text(page, label, x + 10, y - 16, { size: 7.5, font: bold, color: MUTED });
    text(page, name, x + 10, y - 31, { size: 10.5, font: bold });
    lines.slice(0, 5).forEach((l, j) => text(page, l, x + 10, y - 45 - j * 11, { size: 8.5, color: MUTED }));
  }

  // ── Articles ──
  const includeTax = settings.tax?.pricesIncludeTax ?? true;
  const unitLabel = includeTax ? "P.U. TTC" : "P.U. HT";
  y -= boxH + 26;
  page.drawRectangle({ x: M, y: y - 6, width: width - 2 * M, height: 20, color: INK });
  const cols = { desc: M + 8, qty: width - M - 190, unit: width - M - 90, total: width - M - 8 };
  text(page, "DÉSIGNATION", cols.desc, y, { size: 8, font: bold, color: rgb(1, 1, 1) });
  text(page, "QTÉ", cols.qty, y, { size: 8, font: bold, color: rgb(1, 1, 1), align: "right" });
  text(page, unitLabel, cols.unit, y, { size: 8, font: bold, color: rgb(1, 1, 1), align: "right" });
  text(page, "TOTAL", cols.total, y, { size: 8, font: bold, color: rgb(1, 1, 1), align: "right" });
  y -= 24;

  for (const item of order.items) {
    // Commande très longue : on continue sur une nouvelle page.
    if (y < M + 230) {
      page = pdf.addPage([595.28, 841.89]);
      y = height - M - 20;
    }
    const name = item.name.length > 70 ? `${item.name.slice(0, 69)}…` : item.name;
    text(page, name, cols.desc, y);
    if (item.variant) text(page, item.variant, cols.desc, y - 11, { size: 8, color: MUTED });
    text(page, String(item.quantity), cols.qty, y, { align: "right" });
    text(page, money(item.unitPrice), cols.unit, y, { align: "right" });
    text(page, money(item.unitPrice * item.quantity), cols.total, y, { align: "right" });
    const rowH = item.variant ? 28 : 20;
    page.drawLine({ start: { x: M, y: y - rowH + 12 }, end: { x: width - M, y: y - rowH + 12 }, thickness: 0.5, color: LINE });
    y -= rowH;
  }

  // ── Totaux ──
  const taxRate = settings.tax?.rate ?? 20;
  const taxLabel = settings.tax?.label || "TVA";
  const totalHT = order.total - (order.tax || 0);
  const rows: [string, string, boolean?][] = [
    ["Sous-total", money(order.subtotal)],
    ...(order.discount > 0 ? [[`Remise${order.promoCodeLabel ? ` (${order.promoCodeLabel})` : ""}`, `-${money(order.discount)}`] as [string, string]] : []),
    ["Livraison", order.shippingCost > 0 ? money(order.shippingCost) : "Offerte"],
    ["Total HT", money(totalHT)],
    ...(order.tax > 0 ? [[`${taxLabel} ${taxRate} %`, money(order.tax)] as [string, string]] : []),
    ["Total TTC", money(order.total), true],
  ];
  y -= 8;
  const labelX = width - M - 200;
  for (const [label, value, strong] of rows) {
    if (strong) page.drawLine({ start: { x: labelX, y: y + 12 }, end: { x: width - M, y: y + 12 }, thickness: 1, color: INK });
    text(page, label, labelX, y, { font: strong ? bold : regular, size: strong ? 11 : 9.5, color: strong ? INK : MUTED });
    text(page, value, width - M - 8, y, { font: strong ? bold : regular, size: strong ? 11 : 9.5, align: "right" });
    y -= strong ? 18 : 15;
  }

  text(page, `Payée le ${day(order.paidAt || order.createdAt)} par carte bancaire.`, M, y - 6, { size: 8.5, color: MUTED });

  // ── Pied de page ──
  const inv = settings.invoice || {};
  let fy = M + 18;
  if (inv.iban) {
    text(page, `${inv.bankName ? `${inv.bankName} · ` : ""}IBAN ${inv.iban}${inv.bic ? ` · BIC ${inv.bic}` : ""}`, M, fy + 24, { size: 8, color: MUTED });
  }
  if (inv.legalMention) text(page, inv.legalMention, M, fy + 12, { size: 8, color: MUTED });
  text(page, [shop, legal.siret && `SIRET ${legal.siret}`, legal.tva && `TVA ${legal.tva}`].filter(Boolean).join(" · "), M, fy, { size: 7.5, color: MUTED });

  return pdf.save();
}
