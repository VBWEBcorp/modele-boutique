#!/usr/bin/env node
/**
 * Génère les icônes et l'image de partage du site :
 *   src/app/icon.png        512 x 512  (favicon moderne, Google)
 *   src/app/apple-icon.png  180 x 180  (écran d'accueil iPhone)
 *   src/app/favicon.ico     16, 32, 48 (anciens navigateurs, PNG RGBA)
 *   public/og.png           1200 x 630 (partage réseaux sociaux, og:image)
 *
 * Usage :
 *   npm run brand                              monogramme depuis le nom du site
 *   npm run brand -- --logo chemin/logo.png    à partir du logo du client (carré conseillé)
 *   npm run brand -- --color "#0f766e"         couleur de fond du monogramme
 *
 * Google n'affiche une icône que si elle est carrée et servie en 200 : ce
 * script produit toujours du carré, quel que soit le logo fourni.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), [])
);

// Nom et accroche lus dans src/config/site.ts (source unique).
const config = fs.readFileSync(path.join(root, "src/config/site.ts"), "utf8");
const name = args.name || config.match(/name:\s*"([^"]+)"/)?.[1] || "Ma Boutique";
const tagline = args.tagline || config.match(/tagline:\s*"([^"]+)"/)?.[1] || "";
const color = args.color || "#111827";

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const initial = esc([...name.trim()][0]?.toUpperCase() || "B");

async function squareIcon(size) {
  if (args.logo) {
    const pad = Math.round(size * 0.1);
    const logo = await sharp(path.resolve(args.logo))
      .resize(size - 2 * pad, size - 2 * pad, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toBuffer();
    return sharp({ create: { width: size, height: size, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
      .composite([{ input: logo, left: pad, top: pad }])
      .png()
      .toBuffer();
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="22" fill="${esc(color)}"/>
    <text x="50" y="50" dy="0.35em" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="700" font-size="58" fill="#ffffff">${initial}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().png().toBuffer();
}

/** Fichier .ico contenant des PNG RGBA (format accepté par tous les navigateurs actuels). */
function toIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function ogImage() {
  const W = 1200;
  const H = 630;
  const background = sharp({ create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } });
  const layers = [];
  if (args.logo) {
    const logo = await sharp(path.resolve(args.logo)).resize(520, 300, { fit: "inside" }).png().toBuffer();
    const meta = await sharp(logo).metadata();
    layers.push({ input: logo, left: Math.round((W - meta.width) / 2), top: Math.round((H - meta.height) / 2) - (tagline ? 40 : 0) });
  }
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    ${args.logo ? "" : `<text x="600" y="${tagline ? 300 : 330}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="700" font-size="84" fill="#111827">${esc(name)}</text>`}
    ${tagline ? `<text x="600" y="${args.logo ? 520 : 380}" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="36" fill="#6b7280">${esc(tagline)}</text>` : ""}
    <rect x="0" y="${H - 12}" width="${W}" height="12" fill="${esc(color)}"/>
  </svg>`;
  layers.push({ input: Buffer.from(text), left: 0, top: 0 });
  return background.composite(layers).png().toBuffer();
}

const app = path.join(root, "src/app");
fs.writeFileSync(path.join(app, "icon.png"), await squareIcon(512));
fs.writeFileSync(path.join(app, "apple-icon.png"), await squareIcon(180));
fs.writeFileSync(
  path.join(app, "favicon.ico"),
  toIco(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await sharp(await squareIcon(size)).ensureAlpha().png().toBuffer() }))))
);
fs.mkdirSync(path.join(root, "public"), { recursive: true });
fs.writeFileSync(path.join(root, "public/og.png"), await ogImage());

console.log(`Icônes et image de partage générées pour « ${name} »${args.logo ? ` à partir de ${args.logo}` : " (monogramme)"}.`);
