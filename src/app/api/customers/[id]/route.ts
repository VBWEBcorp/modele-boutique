import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";

/** GET /api/customers/[email] (admin) : fiche d'un client, avec ou sans compte. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    await connectDB();
    const email = decodeURIComponent((await params).id).trim().toLowerCase();
    const [user, last, stats] = await Promise.all([
      User.findOne({ email }).select("name email phone addresses createdAt").lean(),
      Order.findOne({ email }).sort({ createdAt: -1 }).select("shippingAddress createdAt").lean(),
      Order.aggregate<{ count: number; total: number; first: Date }>([
        { $match: { email, paymentStatus: "paid" } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$total" }, first: { $min: "$createdAt" } } },
      ]),
    ]);
    if (!user && !last) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    return NextResponse.json({
      _id: email,
      name: user?.name || last?.shippingAddress?.name || email,
      email,
      phone: user?.phone || last?.shippingAddress?.phone,
      addresses: user?.addresses?.length ? user.addresses : last ? [last.shippingAddress] : [],
      createdAt: user?.createdAt || stats[0]?.first || last?.createdAt,
      hasAccount: Boolean(user),
      ordersCount: stats[0]?.count ?? 0,
      totalSpent: stats[0]?.total ?? 0,
    });
  } catch (error) {
    console.error("GET /api/customers/[id] :", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
