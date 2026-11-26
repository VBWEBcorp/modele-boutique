import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, XCircle } from "lucide-react";
import { connectDB } from "@/lib/db";
import { syncOrderPayment } from "@/lib/orders";
import { routes } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";
import Order from "@/models/Order";
import PurchaseTracker from "./PurchaseTracker";

export const metadata: Metadata = { title: "Confirmation de commande", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function ConfirmationPage({ searchParams }: Props) {
  const sp = await searchParams;
  const orderNumber = sp.commande;
  const paymentIntent = sp.payment_intent;
  if (!orderNumber || !paymentIntent) notFound();

  await connectDB();
  let order = await Order.findOne({ orderNumber });
  // L'identifiant du paiement fait office de preuve : sans lui, pas de détail
  // de commande (adresse, articles) pour un numéro deviné.
  if (!order || order.paymentId !== paymentIntent) notFound();

  if (order.paymentStatus !== "paid") {
    await syncOrderPayment(order);
    order = (await Order.findById(order._id))!;
  }

  const paid = order.paymentStatus === "paid";
  const failed = order.paymentStatus === "failed";
  const firstName = order.shippingAddress.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      {paid && (
        <PurchaseTracker
          orderNumber={order.orderNumber}
          total={order.total}
          items={order.items.map((i) => ({ id: String(i.product), name: i.name, price: i.unitPrice, quantity: i.quantity }))}
        />
      )}

      <div className="text-center">
        <div
          className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${
            paid ? "bg-emerald-50 text-emerald-600" : failed ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
          }`}
        >
          {paid ? <Check size={30} /> : failed ? <XCircle size={30} /> : <Clock size={30} />}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          {paid ? `Merci ${firstName}, c'est confirmé !` : failed ? "Le paiement n'a pas abouti" : "Paiement en cours de validation"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-gray-500">
          {paid
            ? `Votre commande ${order.orderNumber} est enregistrée. Un e-mail de confirmation part vers ${order.email}.`
            : failed
              ? "Aucun montant n'a été débité. Vous pouvez réessayer avec un autre moyen de paiement."
              : "Votre banque confirme le paiement. Vous recevrez un e-mail dès que c'est fait, inutile de recommander."}
        </p>
      </div>

      <div className="mt-10 rounded-2xl border border-gray-100 p-6">
        <ul className="space-y-2 text-sm">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-4">
              <span className="text-gray-700">
                {i.quantity} × {i.name}
                {i.variant && <span className="text-gray-400"> · {i.variant}</span>}
              </span>
              <span className="font-medium">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between border-t border-gray-100 pt-4 text-base font-bold">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {failed ? (
          <Link href={routes.checkout()} className="rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
            Réessayer le paiement
          </Link>
        ) : (
          <Link href={routes.track()} className="rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
            Suivre ma commande
          </Link>
        )}
        <Link href={routes.shop()} className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50">
          Continuer mes achats
        </Link>
      </div>
    </div>
  );
}
