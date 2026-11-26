import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  uri: string | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
  uri: null,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Sans MONGODB_URI en développement, une base MongoDB en mémoire démarre toute
 * seule : `npm run dev` fonctionne sur un poste neuf, sans rien installer, et
 * surtout sans jamais toucher la base d'un client.
 */
async function resolveUri(): Promise<string> {
  if (cached.uri) return cached.uri;

  const envUri = process.env.MONGODB_URI;
  if (envUri) {
    cached.uri = envUri;
    return envUri;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI n'est pas défini dans les variables d'environnement");
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const mem = await MongoMemoryServer.create();
  cached.uri = mem.getUri();
  console.log("[db] Pas de MONGODB_URI : base MongoDB en mémoire,", cached.uri);
  return cached.uri;
}

/**
 * Le jeu de démonstration n'a le droit de s'exécuter que sur une base locale
 * (en mémoire ou MongoDB installé sur le poste). Toute autre base est
 * considérée comme réelle et laissée intacte, sauf ALLOW_DEV_SEED=1.
 *
 * Vécu sur un site client : un simple `next dev` lancé avec le .env.local de
 * production réécrivait les prix et ressuscitait des produits supprimés, en
 * direct, puisque les pages lisent la base à chaque requête.
 */
export function seedAutorise(uri: string): boolean {
  if (process.env.ALLOW_DEV_SEED === "1") return true;
  return /(^|@|\/\/)(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(uri);
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = resolveUri().then(async (uri) => {
      const conn = await mongoose.connect(uri, { bufferCommands: false });

      // Compte admin depuis ADMIN_EMAIL / ADMIN_PASSWORD (dev ET prod).
      const { ensureAdminUser } = await import("./ensureAdmin");
      await ensureAdminUser();

      // Catalogue de démonstration : base locale ET vide uniquement.
      if (process.env.NODE_ENV !== "production" && seedAutorise(uri)) {
        const { ensureDemoCatalog } = await import("./demo-seed");
        await ensureDemoCatalog();
      }
      return conn;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Une connexion ratée ne doit pas rester en cache : la requête suivante
    // retente au lieu d'échouer pour toujours.
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
