import { createHash, createHmac } from "node:crypto";

/**
 * Envoi et suppression d'images sur Cloudflare R2 (API compatible S3).
 *
 * Le SDK AWS installait 136 paquets pour deux appels HTTP. Ici, la signature
 * AWS v4 est calculée à la main (vérifiée contre l'exemple officiel d'AWS dans
 * src/lib/__tests__/r2.test.ts) et l'appel part avec fetch.
 *
 * Variables : R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 * R2_BUCKET_NAME, R2_PUBLIC_URL (domaine public du bucket, sans barre finale).
 */

const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();

/** Encodage d'un chemin S3 : chaque segment selon la RFC 3986. */
function encodePath(path: string): string {
  return path
    .split("/")
    .map((seg) =>
      encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    )
    .join("/");
}

export interface SignInput {
  method: string;
  host: string;
  path: string;
  headers: Record<string, string>;
  payloadHash: string;
  region: string;
  service: string;
  accessKeyId: string;
  secretAccessKey: string;
  date: Date;
}

/** Calcule l'en-tête Authorization AWS Signature Version 4. */
export function signV4(input: SignInput): { authorization: string; amzDate: string } {
  const amzDate = input.date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const headers: Record<string, string> = {
    ...Object.fromEntries(Object.entries(input.headers).map(([k, v]) => [k.toLowerCase(), v.trim()])),
    host: input.host,
    "x-amz-content-sha256": input.payloadHash,
    "x-amz-date": amzDate,
  };
  const names = Object.keys(headers).sort();
  const canonicalHeaders = names.map((n) => `${n}:${headers[n]}\n`).join("");
  const signedHeaders = names.join(";");

  const canonicalRequest = [
    input.method,
    encodePath(input.path),
    "",
    canonicalHeaders,
    signedHeaders,
    input.payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${input.region}/${input.service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonicalRequest)].join("\n");

  const kDate = hmac(`AWS4${input.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, input.region);
  const kService = hmac(kRegion, input.service);
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  return {
    amzDate,
    authorization: `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

function config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    throw new Error(
      "Stockage d'images non configuré : renseignez R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME et R2_PUBLIC_URL."
    );
  }
  return { host: `${accountId}.r2.cloudflarestorage.com`, accessKeyId, secretAccessKey, bucket, publicUrl };
}

export function isR2Configured(): boolean {
  try {
    config();
    return true;
  } catch {
    return false;
  }
}

async function r2Request(method: "PUT" | "DELETE", key: string, body?: Uint8Array, contentType?: string) {
  const c = config();
  const path = `/${c.bucket}/${key}`;
  const payloadHash = sha256(body ?? "");
  const headers: Record<string, string> = contentType ? { "content-type": contentType } : {};
  const { authorization, amzDate } = signV4({
    method,
    host: c.host,
    path,
    headers,
    payloadHash,
    region: "auto",
    service: "s3",
    accessKeyId: c.accessKeyId,
    secretAccessKey: c.secretAccessKey,
    date: new Date(),
  });

  const res = await fetch(`https://${c.host}${encodePath(path)}`, {
    method,
    headers: {
      ...headers,
      authorization,
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      ...(contentType ? { "cache-control": "public, max-age=31536000, immutable" } : {}),
    },
    body: body ? Buffer.from(body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok && !(method === "DELETE" && res.status === 404)) {
    throw new Error(`R2 ${method} ${key} : HTTP ${res.status} ${await res.text().catch(() => "")}`.trim());
  }
  return c;
}

/**
 * Envoie un fichier et renvoie son URL publique. Le nom est horodaté : une
 * image remplacée change d'adresse, donc aucun cache ne sert l'ancienne.
 */
export async function uploadFile(file: Uint8Array, fileName: string, contentType: string, folder = "products"): Promise<string> {
  const safe = fileName.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^-+|-+$/g, "") || "image";
  const key = `${folder}/${Date.now()}-${safe}`;
  const c = await r2Request("PUT", key, file, contentType);
  return `${c.publicUrl}/${key}`;
}

/** Supprime un fichier à partir de son URL publique. Sans effet hors du bucket. */
export async function deleteFile(fileUrl: string): Promise<void> {
  const c = config();
  if (!fileUrl.startsWith(`${c.publicUrl}/`)) return;
  await r2Request("DELETE", fileUrl.slice(c.publicUrl.length + 1));
}
