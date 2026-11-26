import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { auth } from "@/lib/auth";
import Order from "@/models/Order";
import { createParcel } from "@/lib/sendcloud";
import { sendEmail } from "@/lib/email";
import { shippingEmail } from "@/lib/emails";
import { getSettings } from "@/lib/settings";

const FULFILLMENT_LABELS: Record<string, string> = {
  pending: "En attente",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  returned: "Retournée",
};

// GET /api/orders/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;

    const filter: Record<string, unknown> = { _id: id };
    if (session.user.role !== "admin") {
      filter.$or = [{ user: session.user.id }, { email: session.user.email?.toLowerCase() }];
    }

    const order = await Order.findOne(filter)
      .populate("user", "name email phone")
      .populate("items.product", "name slug images")
      .lean();

    if (!order) {
      return NextResponse.json(
        { error: "Commande non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT /api/orders/[id] : Modifier statut (admin)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;
    const body = await req.json();

    const order = await Order.findById(id);
    if (!order) {
      return NextResponse.json(
        { error: "Commande non trouvée" },
        { status: 404 }
      );
    }

    const wasShipped = order.fulfillmentStatus === "shipped";

    // Mise à jour du statut (tracée dans l'historique de la commande)
    if (body.fulfillmentStatus && FULFILLMENT_LABELS[body.fulfillmentStatus] && body.fulfillmentStatus !== order.fulfillmentStatus) {
      order.fulfillmentStatus = body.fulfillmentStatus;
      order.timeline.push({ action: `Statut : ${FULFILLMENT_LABELS[body.fulfillmentStatus]}`, user: session.user.id as never, date: new Date() });
    }
    if (body.paymentStatus && ["pending", "paid", "failed", "refunded"].includes(body.paymentStatus)) {
      order.paymentStatus = body.paymentStatus;
    }
    // Numéro de suivi saisi à la main (sans Sendcloud)
    if (body.tracking && typeof body.tracking === "object") {
      order.tracking = {
        carrier: String(body.tracking.carrier || "").slice(0, 60) || undefined,
        trackingNumber: String(body.tracking.trackingNumber || "").slice(0, 80) || undefined,
        trackingUrl: String(body.tracking.trackingUrl || "").startsWith("https://") ? String(body.tracking.trackingUrl) : undefined,
      };
    }
    if (body.notes !== undefined) {
      order.notes = body.notes;
    }

    // Expédier via Sendcloud
    if (body.action === "ship" && body.shippingMethodId) {
      try {
        const parcelResult = await createParcel({
          name: order.shippingAddress.name,
          address: order.shippingAddress.street,
          city: order.shippingAddress.city,
          postalCode: order.shippingAddress.zip,
          country: order.shippingAddress.country,
          email: order.email,
          phone: order.shippingAddress.phone,
          orderNumber: order.orderNumber,
          weight: 500, // poids par défaut, à calculer
          shippingMethodId: body.shippingMethodId,
        });

        if (parcelResult.parcel) {
          order.sendcloudParcelId = parcelResult.parcel.id.toString();
          order.tracking = {
            carrier: parcelResult.parcel.carrier?.code,
            trackingNumber: parcelResult.parcel.tracking_number,
            trackingUrl: parcelResult.parcel.tracking_url,
          };
          order.fulfillmentStatus = "shipped";
        }
      } catch (err) {
        console.error("Sendcloud error:", err);
      }
    }

    await order.save();

    // Le client est prévenu une seule fois, au passage à « expédiée ».
    if (!wasShipped && order.fulfillmentStatus === "shipped") {
      const settings = await getSettings();
      await sendEmail({ to: order.email, ...shippingEmail(order, settings.name), kind: "expedition", reference: order.orderNumber });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("PUT /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
