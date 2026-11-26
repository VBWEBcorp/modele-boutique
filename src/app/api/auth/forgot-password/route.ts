import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { passwordResetEmail } from "@/lib/emails";
import { absoluteUrl, routes } from "@/lib/routes";
import { getSettings } from "@/lib/settings";
import User from "@/models/User";

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

/**
 * POST /api/auth/forgot-password : envoie un lien de réinitialisation (1 h).
 * Réponse identique que le compte existe ou non : on ne révèle pas quelles
 * adresses ont un compte. Seule l'empreinte du jeton est stockée.
 */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Adresse e-mail invalide" }, { status: 400 });

  try {
    await connectDB();
    const user = await User.findOne({ email: parsed.data.email });
    if (user) {
      const token = randomBytes(32).toString("hex");
      user.passwordResetToken = createHash("sha256").update(token).digest("hex");
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      const settings = await getSettings();
      const mail = passwordResetEmail({ name: user.name, link: absoluteUrl(routes.resetPassword(token)), shopName: settings.name });
      await sendEmail({ to: user.email, ...mail, kind: "mot-de-passe" });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/auth/forgot-password :", error);
    return NextResponse.json({ error: "Service momentanément indisponible" }, { status: 500 });
  }
}
