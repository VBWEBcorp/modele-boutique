import { refreshShop } from "@/lib/revalidate";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Content from "@/models/Content";
import { LEGAL_PAGES, toLegalSettings } from "@/lib/legal";
import { getSettings } from "@/lib/settings";

// GET /api/content : Liste ou single par key
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const key = searchParams.get("key");

    // Admin : textes légaux tels que le site les génère, pour préremplir l'éditeur.
    if (searchParams.get("defaults") === "legal") {
      const session = await auth();
      if (session?.user.role !== "admin") return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
      const legal = toLegalSettings(await getSettings());
      return NextResponse.json(Object.fromEntries(Object.values(LEGAL_PAGES).map((p) => [p.contentKey, p.build(legal).trim()])));
    }

    if (key) {
      const content = await Content.findOne({ key }).lean();
      return NextResponse.json(content || { key, value: "" });
    }

    const contents = await Content.find().sort({ key: 1 }).lean();
    return NextResponse.json(contents);
  } catch (error) {
    console.error("GET /api/content error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST /api/content : Créer ou mettre à jour (admin)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();
    if (!body?.key || typeof body.key !== "string") {
      return NextResponse.json({ error: "Clé manquante" }, { status: 400 });
    }

    // Champ vidé : on supprime l'écart, le site retrouve son texte d'origine.
    if (!String(body.value ?? "").trim()) {
      await Content.deleteOne({ key: body.key });
      refreshShop();
      return NextResponse.json({ key: body.key, value: "" });
    }

    const content = await Content.findOneAndUpdate(
      { key: body.key },
      {
        ...body,
        updatedBy: session.user.id,
      },
      { upsert: true, new: true, runValidators: true }
    );

    refreshShop();
    return NextResponse.json(content);
  } catch (error) {
    console.error("POST /api/content error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE /api/content
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await connectDB();
    const { key } = await req.json();

    await Content.findOneAndDelete({ key });
    refreshShop();
    return NextResponse.json({ message: "Contenu supprimé" });
  } catch (error) {
    console.error("DELETE /api/content error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
