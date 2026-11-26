import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@/lib/catalog";

// GET /api/search?q=... : suggestions de la barre de recherche (6 produits max).
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || "";
  if (q.length < 2) return NextResponse.json({ products: [], total: 0 });
  try {
    const { products, total } = await listProducts({ q, perPage: 6 });
    return NextResponse.json(
      {
        total,
        products: products.map((p) => ({ id: p.id, name: p.name, slug: p.slug, price: p.price, priceFrom: p.priceFrom, image: p.image })),
      },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("GET /api/search :", error);
    return NextResponse.json({ products: [], total: 0 }, { status: 500 });
  }
}
