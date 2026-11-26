import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

const schema = z.object({
  token: z.string().min(20),
  password: z.string().min(8, "8 caractères minimum").max(200),
});

/** POST : nouveau mot de passe à partir d'un lien valide. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Données invalides" }, { status: 400 });
  }
  try {
    await connectDB();
    const user = await User.findOne({ passwordResetToken: hash(parsed.data.token), passwordResetExpires: { $gt: new Date() } });
    if (!user) return NextResponse.json({ error: "Lien invalide ou expiré. Demandez-en un nouveau." }, { status: 400 });

    user.passwordHash = parsed.data.password; // haché par le hook pre-save
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();
    return NextResponse.json({ ok: true, email: user.email });
  } catch (error) {
    console.error("POST /api/auth/reset-password :", error);
    return NextResponse.json({ error: "Service momentanément indisponible" }, { status: 500 });
  }
}

/** GET ?token= : le lien est-il encore valable ? (message immédiat sur la page) */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ valid: false }, { status: 400 });
  try {
    await connectDB();
    const user = await User.exists({ passwordResetToken: hash(token), passwordResetExpires: { $gt: new Date() } });
    return NextResponse.json({ valid: Boolean(user) });
  } catch {
    return NextResponse.json({ valid: false }, { status: 500 });
  }
}
