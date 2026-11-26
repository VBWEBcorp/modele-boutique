import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";

export interface CustomerRow {
  _id: string; // l'e-mail : identifiant commun aux clients avec et sans compte
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  hasAccount: boolean;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt?: string;
}

/**
 * GET /api/customers (admin) : tous les clients, qu'ils aient un compte ou
 * qu'ils aient commandé sans. La commande porte l'e-mail : c'est lui qui relie.
 */
export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  try {
    await connectDB();
    const [buyers, users] = await Promise.all([
      Order.aggregate<{ _id: string; name: string; phone?: string; count: number; total: number; first: Date; last: Date }>([
        { $match: { paymentStatus: "paid" } },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: "$email",
            name: { $last: "$shippingAddress.name" },
            phone: { $last: "$shippingAddress.phone" },
            count: { $sum: 1 },
            total: { $sum: "$total" },
            first: { $first: "$createdAt" },
            last: { $last: "$createdAt" },
          },
        },
      ]),
      User.find({ role: "customer" }).select("name email phone createdAt").lean(),
    ]);

    const rows = new Map<string, CustomerRow>();
    for (const u of users) {
      rows.set(u.email, {
        _id: u.email,
        name: u.name,
        email: u.email,
        phone: u.phone,
        createdAt: new Date(u.createdAt).toISOString(),
        hasAccount: true,
        ordersCount: 0,
        totalSpent: 0,
      });
    }
    for (const b of buyers) {
      const existing = rows.get(b._id);
      rows.set(b._id, {
        _id: b._id,
        name: existing?.name || b.name,
        email: b._id,
        phone: existing?.phone || b.phone,
        createdAt: existing?.createdAt || new Date(b.first).toISOString(),
        hasAccount: Boolean(existing),
        ordersCount: b.count,
        totalSpent: b.total,
        lastOrderAt: new Date(b.last).toISOString(),
      });
    }

    const list = [...rows.values()].sort((a, b) => (b.lastOrderAt || b.createdAt).localeCompare(a.lastOrderAt || a.createdAt));
    return NextResponse.json(list);
  } catch (error) {
    console.error("GET /api/customers :", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
