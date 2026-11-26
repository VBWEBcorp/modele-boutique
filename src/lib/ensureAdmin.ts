import User from "@/models/User";

/**
 * Assure l'existence du compte admin à partir de ADMIN_EMAIL / ADMIN_PASSWORD
 * (et ADMIN_NAME). Fonctionne en production : c'est ce qui crée l'admin sur
 * Netlify, en posant simplement les variables.
 *
 * Idempotent, et le mot de passe stocké est réaligné sur la variable s'il
 * diffère : « la variable d'env = le mot de passe » reste toujours vrai.
 * Sans les deux variables, ne fait rien. Ne lève jamais.
 */
export async function ensureAdminUser(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const name = process.env.ADMIN_NAME?.trim() || "Admin";

  try {
    const existing = await User.findOne({ email });

    if (existing) {
      let changed = false;
      if (existing.role !== "admin") {
        existing.role = "admin";
        changed = true;
      }
      if (!(await existing.comparePassword(password))) {
        existing.passwordHash = password; // haché par le hook pre-save
        changed = true;
      }
      if (changed) await existing.save();
      return;
    }

    await User.create({ email, name, passwordHash: password, role: "admin" });
    console.log(`[admin] Compte admin créé : ${email}`);
  } catch (err) {
    // Par exemple deux démarrages à froid simultanés (clé unique) : sans gravité.
    console.error("[admin] ensureAdminUser a échoué (ignoré) :", err);
  }
}
