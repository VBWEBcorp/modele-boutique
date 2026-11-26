import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { renderInvoice } from "@/lib/invoice";
import Order from "@/models/Order";
import SiteSettings, { type ISiteSettings } from "@/models/SiteSettings";

/**
 * GET /api/orders/[id]/invoice : facture PDF d'une commande payée.
 * Le client télécharge les siennes (compte ou même e-mail), l'admin toutes.
 *
 * Le numéro de facture est attribué une seule fois, à la première demande,
 * par incrément ATOMIQUE du compteur : deux téléchargements simultanés ne
 * peuvent pas produire deux factures au même numéro (obligation légale).
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

    await connectDB();
    const { id } = await params;
    let order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });

    const isAdmin = session.user.role === "admin";
    const isOwner = String(order.user || "") === session.user.id || order.email === session.user.email?.toLowerCase();
    if (!isAdmin && !isOwner) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    if (order.paymentStatus !== "paid" && !isAdmin) {
      return NextResponse.json({ error: "Facture disponible après paiement" }, { status: 400 });
    }

    const settings: Partial<ISiteSettings> = (await SiteSettings.findOne().lean<ISiteSettings>()) || {};
    if (settings.invoice?.enabled === false) return NextResponse.json({ error: "Facturation désactivée" }, { status: 400 });

    if (!order.invoiceNumber && order.paymentStatus === "paid") {
      // nextNumber = prochain numéro à attribuer. Initialisé à 1 s'il manque,
      // puis incrémenté atomiquement : la valeur obtenue moins un est la nôtre.
      if (!(await SiteSettings.exists({}))) await SiteSettings.create({});
      await SiteSettings.updateOne({ "invoice.nextNumber": { $exists: false } }, { $set: { "invoice.nextNumber": 1 } });
      const counter = await SiteSettings.findOneAndUpdate({}, { $inc: { "invoice.nextNumber": 1 } }, { new: true }).lean();
      const num = (counter?.invoice?.nextNumber ?? 2) - 1;
      const prefix = counter?.invoice?.prefix || "FAC-";
      const updated = await Order.findOneAndUpdate(
        { _id: order._id, invoiceNumber: { $in: [null, ""] } },
        { $set: { invoiceNumber: `${prefix}${new Date().getFullYear()}-${String(num).padStart(4, "0")}`, invoiceIssuedAt: new Date() } },
        { new: true }
      );
      // Un autre appel a numéroté la facture entre-temps : on relit la sienne.
      order = updated ?? (await Order.findById(order._id))!;
    }

    const pdf = await renderInvoice(order, settings);
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${order.invoiceNumber || order.orderNumber}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/orders/[id]/invoice :", error);
    return NextResponse.json({ error: "Facture indisponible pour le moment" }, { status: 500 });
  }
}
