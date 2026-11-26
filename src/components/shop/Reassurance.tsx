import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import type { ShopSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/utils";

/**
 * Les trois réponses qu'un acheteur cherche avant de payer : livraison,
 * retours, sécurité. Les chiffres viennent des réglages : ils disent toujours
 * la même chose que le panier et les CGV.
 */
export default function Reassurance({ settings, compact = false }: { settings: ShopSettings; compact?: boolean }) {
  const { shipping, returns } = settings;
  const items = [
    {
      icon: Truck,
      title:
        shipping.homeFreeThreshold > 0
          ? `Livraison offerte dès ${formatPrice(shipping.homeFreeThreshold)}`
          : `Livraison ${formatPrice(shipping.homeRate)}`,
      text: `Expédiée sous ${shipping.handlingDays[1] || 1} jour${(shipping.handlingDays[1] || 1) > 1 ? "s" : ""} ouvré${(shipping.handlingDays[1] || 1) > 1 ? "s" : ""}, reçue en ${shipping.transitDays[0]} à ${shipping.transitDays[1]} jours.`,
    },
    {
      icon: RotateCcw,
      title: `Retours sous ${returns.days} jours`,
      text: returns.free ? "Retour gratuit, remboursement rapide." : "Vous changez d'avis ? Renvoyez simplement l'article.",
    },
    { icon: ShieldCheck, title: "Paiement sécurisé", text: "Carte bancaire, Apple Pay et Google Pay, chiffrés par Stripe." },
  ];

  return (
    <ul className={compact ? "space-y-3" : "grid gap-4 sm:grid-cols-3"}>
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-700">
            <Icon size={17} aria-hidden />
          </span>
          <span>
            <span className="block text-[13px] font-semibold text-gray-900">{title}</span>
            <span className="block text-[12px] leading-relaxed text-gray-500">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
