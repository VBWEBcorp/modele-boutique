"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { formatPrice, formatDate } from "@/lib/utils";
import { ArrowLeft, Truck, Package, FileDown } from "lucide-react";
import Link from "next/link";
import toast from "@/lib/toast";

interface Order {
  _id: string;
  orderNumber: string;
  email: string;
  user?: { name: string; email: string; phone?: string };
  shippingMethod?: "home" | "pickup";
  pickupPoint?: { name: string; street: string; zip: string; city: string };
  paymentId?: string;
  promoCodeLabel?: string;
  timeline?: { action: string; details?: string; date: string }[];
  items: {
    product: { name: string; slug: string; images?: { url: string }[] };
    name: string;
    variant?: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  shippingAddress: {
    name: string;
    street: string;
    city: string;
    zip: string;
    country: string;
    phone?: string;
  };
  paymentMethod: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  tracking?: {
    carrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  };
  notes?: string;
  createdAt: string;
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [tracking, setTracking] = useState({ carrier: "", trackingNumber: "", trackingUrl: "" });

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setOrder(data);
          setTracking({
            carrier: data.tracking?.carrier || "",
            trackingNumber: data.tracking?.trackingNumber || "",
            trackingUrl: data.tracking?.trackingUrl || "",
          });
        }
        setLoading(false);
      });
  }, [id]);

  async function update(patch: Record<string, unknown>, message: string) {
    setUpdating(true);
    const res = await fetch(`/api/orders/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setOrder(await res.json());
      toast.success(message);
    } else {
      toast.error("Mise à jour impossible");
    }
    setUpdating(false);
  }

  function updateStatus(field: string, value: string) {
    const shipping = field === "fulfillmentStatus" && value === "shipped";
    return update(
      { [field]: value },
      shipping ? "Commande expédiée : le client a reçu un e-mail" : "Statut mis à jour"
    );
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-100 rounded w-1/3" />
        <div className="h-64 bg-gray-100 rounded" />
      </div>
    );
  }

  if (!order) {
    return <div className="text-gray-500">Commande non trouvée</div>;
  }

  return (
    <div>
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-black mb-6"
      >
        <ArrowLeft size={16} /> Retour aux commandes
      </Link>

      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">
            Commande {order.orderNumber}
          </h1>
          <p className="text-gray-500 text-sm">
            {formatDate(order.createdAt)}
          </p>
        </div>
        <a
          href={`/api/orders/${order._id}/invoice`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition px-4 py-2 rounded-lg"
        >
          <FileDown size={14} /> Télécharger la facture
        </a>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Détails commande */}
        <div className="lg:col-span-2 space-y-6">
          {/* Articles */}
          <div className="bg-white rounded-xl border">
            <div className="p-4 border-b flex items-center gap-2">
              <Package size={18} />
              <h2 className="font-semibold">Articles</h2>
            </div>
            <div className="divide-y">
              {order.items.map((item, i) => (
                <div key={i} className="p-4 flex justify-between">
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    {item.variant && (
                      <p className="text-xs text-gray-500">{item.variant}</p>
                    )}
                    <p className="text-xs text-gray-500">
                      Qté: {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-sm">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="p-4 border-t space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Sous-total</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Remise{order.promoCodeLabel ? ` (${order.promoCodeLabel})` : ""}</span>
                  <span>-{formatPrice(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Livraison</span>
                <span>{order.shippingCost > 0 ? formatPrice(order.shippingCost) : "Offerte"}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Suivi du colis (saisie manuelle, sans Sendcloud) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update({ tracking }, "Suivi enregistré");
            }}
            className="bg-white rounded-xl border p-6 space-y-3"
          >
            <h2 className="font-semibold">Suivi du colis</h2>
            <p className="text-xs text-gray-500">
              Renseignez le suivi puis passez la commande en « Expédiée » : le client reçoit un e-mail avec ces informations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={tracking.carrier} onChange={(e) => setTracking({ ...tracking, carrier: e.target.value })} placeholder="Transporteur (Colissimo...)" className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <input value={tracking.trackingNumber} onChange={(e) => setTracking({ ...tracking, trackingNumber: e.target.value })} placeholder="Numéro de suivi" className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              <input value={tracking.trackingUrl} onChange={(e) => setTracking({ ...tracking, trackingUrl: e.target.value })} placeholder="Lien de suivi (https://...)" className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <button type="submit" disabled={updating} className="bg-gray-900 text-white text-[13px] px-4 py-2 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50">
              Enregistrer le suivi
            </button>
          </form>

          {/* Statuts */}
          <div className="bg-white rounded-xl border p-6 space-y-4">
            <h2 className="font-semibold">Gestion</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut paiement
                </label>
                <select
                  value={order.paymentStatus}
                  onChange={(e) =>
                    updateStatus("paymentStatus", e.target.value)
                  }
                  disabled={updating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="pending">En attente</option>
                  <option value="paid">Payé</option>
                  <option value="failed">Échoué</option>
                  <option value="refunded">Remboursé</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut livraison
                </label>
                <select
                  value={order.fulfillmentStatus}
                  onChange={(e) =>
                    updateStatus("fulfillmentStatus", e.target.value)
                  }
                  disabled={updating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="pending">En attente</option>
                  <option value="processing">En préparation</option>
                  <option value="shipped">Expédié</option>
                  <option value="delivered">Livré</option>
                  <option value="returned">Retourné</option>
                </select>
              </div>
            </div>

            {/* Tracking */}
            {order.tracking?.trackingNumber && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                <Truck size={18} className="text-blue-600" />
                <div className="text-sm">
                  <p className="font-medium">
                    {[order.tracking.carrier, order.tracking.trackingNumber].filter(Boolean).join(" : ")}
                  </p>
                  {order.tracking.trackingUrl && (
                    <a
                      href={order.tracking.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Suivre le colis
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Client */}
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">Client</h2>
            <p className="text-sm font-medium">{order.shippingAddress.name}</p>
            <a href={`mailto:${order.email}`} className="text-sm text-gray-500 hover:underline">{order.email}</a>
            {order.shippingAddress.phone && <p className="text-sm text-gray-500">{order.shippingAddress.phone}</p>}
            <p className="mt-2 text-xs text-gray-400">{order.user ? "Client avec compte" : "Commande sans compte"}</p>
          </div>

          {/* Adresse */}
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">{order.shippingMethod === "pickup" ? "Livraison en point relais" : "Adresse de livraison"}</h2>
            {order.shippingMethod === "pickup" && order.pickupPoint && (
              <div className="mb-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                <p className="font-medium">{order.pickupPoint.name}</p>
                <p>{order.pickupPoint.street}</p>
                <p>{order.pickupPoint.zip} {order.pickupPoint.city}</p>
              </div>
            )}
            <div className="text-sm text-gray-600 space-y-1">
              <p>{order.shippingAddress.name}</p>
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.zip} {order.shippingAddress.city}
              </p>
              <p>{order.shippingAddress.country}</p>
              {order.shippingAddress.phone && (
                <p>{order.shippingAddress.phone}</p>
              )}
            </div>
          </div>

          {/* Paiement */}
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">Paiement</h2>
            <p className="text-sm text-gray-600">Carte bancaire (Stripe)</p>
            {order.paymentId && (
              <a
                href={`https://dashboard.stripe.com/payments/${order.paymentId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block text-xs text-gray-500 hover:underline"
              >
                Voir le paiement dans Stripe
              </a>
            )}
          </div>

          {/* Historique */}
          {order.timeline && order.timeline.length > 0 && (
            <div className="bg-white rounded-xl border p-6">
              <h2 className="font-semibold mb-3">Historique</h2>
              <ol className="space-y-2 text-sm">
                {[...order.timeline].reverse().map((t, i) => (
                  <li key={i}>
                    <p className="text-gray-800">{t.action}</p>
                    <p className="text-xs text-gray-400">
                      {formatDate(t.date)}
                      {t.details ? ` · ${t.details}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
