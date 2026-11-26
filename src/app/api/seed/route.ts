import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { seedDemoCatalog } from "@/lib/demo-seed";
import { refreshShop } from "@/lib/revalidate";
import Product from "@/models/Product";

// POST /api/seed : catalogue de démonstration (admin, base sans produit uniquement)
export async function POST() {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    await connectDB();
    if ((await Product.countDocuments()) > 0) {
      return NextResponse.json({ error: "Des produits existent déjà : la démonstration ne s'installe que sur une boutique vide." }, { status: 400 });
    }
    const result = await seedDemoCatalog();
    refreshShop();
    return NextResponse.json({ message: "Catalogue de démonstration créé", ...result });
  } catch (error) {
    console.error("POST /api/seed :", error);
    return NextResponse.json({ error: "Création impossible" }, { status: 500 });
  }
}
