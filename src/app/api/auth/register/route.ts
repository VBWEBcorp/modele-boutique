import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/emails";
import { getSettings } from "@/lib/settings";
import Order from "@/models/Order";
import User from "@/models/User";

const schema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(120),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").max(200),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Formulaire incomplet" }, { status: 400 });
  }
  const { name, email, password } = parsed.data;

  try {
    await connectDB();
    if (await User.exists({ email })) {
      return NextResponse.json({ error: "Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez le mot de passe." }, { status: 409 });
    }

    const user = await User.create({ name, email, passwordHash: password, role: "customer" });
    // Les commandes passées sans compte avec cette adresse rejoignent le compte.
    await Order.updateMany({ email, user: { $exists: false } }, { $set: { user: user._id } });

    const settings = await getSettings();
    await sendEmail({ to: email, ...welcomeEmail({ name, shopName: settings.name }), kind: "bienvenue" });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/auth/register :", error);
    return NextResponse.json({ error: "Inscription impossible pour le moment" }, { status: 500 });
  }
}
