import type { IOrder } from "@/models/Order";
import { absoluteUrl, routes } from "./routes";
import { formatPrice } from "./utils";
import {
  emailButton,
  emailDivider,
  emailHeading,
  emailInfoBox,
  emailOrderTable,
  emailParagraph,
  emailShell,
  esc,
} from "./email-layout";

/**
 * Tous les e-mails transactionnels de la boutique. Chaque fonction renvoie
 * { subject, html } ; l'envoi passe par lib/email.ts (journalisé).
 */

type Built = { subject: string; html: string };

function orderRows(order: IOrder) {
  return [
    { label: "Sous-total", value: formatPrice(order.subtotal) },
    ...(order.discount > 0
      ? [{ label: `Remise${order.promoCodeLabel ? ` (${esc(order.promoCodeLabel)})` : ""}`, value: `-${formatPrice(order.discount)}` }]
      : []),
    { label: "Livraison", value: order.shippingCost > 0 ? formatPrice(order.shippingCost) : "Offerte" },
    { label: "Total payé", value: formatPrice(order.total), strong: true },
  ];
}

function orderItems(order: IOrder) {
  return order.items.map((i) => ({
    name: i.name,
    variant: i.variant,
    quantity: i.quantity,
    total: formatPrice(i.unitPrice * i.quantity),
  }));
}

function deliveryBlock(order: IOrder): string {
  if (order.shippingMethod === "pickup" && order.pickupPoint) {
    const p = order.pickupPoint;
    return `<strong>Point relais</strong><br>${esc(p.name)}<br>${esc(p.street)}<br>${esc(p.zip)} ${esc(p.city)}`;
  }
  const a = order.shippingAddress;
  return `<strong>Livraison à domicile</strong><br>${esc(a.name)}<br>${esc(a.street)}<br>${esc(a.zip)} ${esc(a.city)}`;
}

export function orderConfirmationEmail(order: IOrder, shopName: string): Built {
  const firstName = order.shippingAddress.name.split(" ")[0];
  return {
    subject: `Confirmation de votre commande ${order.orderNumber}`,
    html: emailShell({
      shopName,
      title: `Commande ${order.orderNumber}`,
      preheader: `Merci ${firstName}, votre commande est confirmée.`,
      content:
        emailHeading(`Merci pour votre commande, ${esc(firstName)}`) +
        emailParagraph(
          `Votre paiement est bien reçu. Nous préparons la commande <strong>${esc(order.orderNumber)}</strong> et vous écrivons dès son expédition.`
        ) +
        emailOrderTable({ items: orderItems(order), rows: orderRows(order) }) +
        emailInfoBox(deliveryBlock(order)) +
        emailButton(absoluteUrl(routes.track()), "Suivre ma commande") +
        emailParagraph(
          `Une question ? Répondez simplement à cet e-mail, nous vous répondons rapidement.`
        ),
    }),
  };
}

export function adminOrderEmail(order: IOrder, shopName: string): Built {
  const a = order.shippingAddress;
  return {
    subject: `Nouvelle commande ${order.orderNumber} : ${formatPrice(order.total)}`,
    html: emailShell({
      shopName,
      title: `Nouvelle commande ${order.orderNumber}`,
      preheader: `${a.name} · ${formatPrice(order.total)}`,
      content:
        emailHeading(`Nouvelle commande payée`) +
        emailParagraph(
          `<strong>${esc(a.name)}</strong> · <a href="mailto:${esc(order.email)}" style="color:inherit;">${esc(order.email)}</a>${
            a.phone ? ` · ${esc(a.phone)}` : ""
          }`
        ) +
        emailOrderTable({ items: orderItems(order), rows: orderRows(order) }) +
        emailInfoBox(deliveryBlock(order)) +
        (order.notes ? emailInfoBox(`<strong>Note du client</strong><br>${esc(order.notes)}`) : "") +
        emailButton(absoluteUrl(`/admin/orders/${order._id}`), "Ouvrir la commande"),
    }),
  };
}

export function shippingEmail(order: IOrder, shopName: string): Built {
  const t = order.tracking || {};
  return {
    subject: `Votre commande ${order.orderNumber} est en route`,
    html: emailShell({
      shopName,
      title: "Commande expédiée",
      preheader: "Votre colis vient de partir.",
      content:
        emailHeading("Votre colis est en route") +
        emailParagraph(`La commande <strong>${esc(order.orderNumber)}</strong> vient d'être expédiée.`) +
        (t.trackingNumber
          ? emailInfoBox(
              `${t.carrier ? `<strong>${esc(t.carrier)}</strong><br>` : ""}Numéro de suivi : ${esc(t.trackingNumber)}`
            )
          : "") +
        (t.trackingUrl ? emailButton(t.trackingUrl, "Suivre le colis") : emailButton(absoluteUrl(routes.track()), "Suivre ma commande")),
    }),
  };
}

export function passwordResetEmail(input: { name: string; link: string; shopName: string; setup?: boolean }): Built {
  const title = input.setup ? "Activez votre espace client" : "Réinitialisation de votre mot de passe";
  return {
    subject: title,
    html: emailShell({
      shopName: input.shopName,
      title,
      content:
        emailHeading(title) +
        emailParagraph(
          input.setup
            ? `Bonjour ${esc(input.name)}, choisissez votre mot de passe pour retrouver vos commandes et leur suivi à tout moment.`
            : `Bonjour ${esc(input.name)}, cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe. Le lien est valable une heure.`
        ) +
        emailButton(input.link, input.setup ? "Choisir mon mot de passe" : "Choisir un nouveau mot de passe") +
        emailDivider() +
        emailParagraph(
          `<span style="font-size:13px;">Vous n'êtes pas à l'origine de cette demande ? Ignorez simplement cet e-mail.</span>`
        ),
    }),
  };
}

export function welcomeEmail(input: { name: string; shopName: string }): Built {
  return {
    subject: `Bienvenue chez ${input.shopName}`,
    html: emailShell({
      shopName: input.shopName,
      title: "Bienvenue",
      content:
        emailHeading(`Bienvenue, ${esc(input.name)}`) +
        emailParagraph("Votre compte est créé. Vous y retrouverez vos commandes, vos adresses et vos favoris.") +
        emailButton(absoluteUrl(routes.shop()), "Découvrir la boutique"),
    }),
  };
}

export function contactNotificationEmail(input: {
  shopName: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
}): Built {
  return {
    subject: `Message de ${input.name}${input.subject ? ` : ${input.subject}` : ""}`,
    html: emailShell({
      shopName: input.shopName,
      title: "Nouveau message",
      content:
        emailHeading("Nouveau message depuis le site") +
        emailParagraph(`<strong>${esc(input.name)}</strong> · ${esc(input.email)}`) +
        (input.subject ? emailParagraph(`<strong>Sujet :</strong> ${esc(input.subject)}`) : "") +
        emailInfoBox(esc(input.message).replace(/\n/g, "<br>")) +
        emailParagraph(`<span style="font-size:13px;">Répondez directement à cet e-mail pour écrire à ${esc(input.name)}.</span>`),
    }),
  };
}

export function contactAckEmail(input: { shopName: string; name: string }): Built {
  return {
    subject: `Nous avons bien reçu votre message`,
    html: emailShell({
      shopName: input.shopName,
      title: "Message reçu",
      content:
        emailHeading(`Merci ${esc(input.name)}`) +
        emailParagraph("Votre message est bien arrivé. Nous vous répondons dans les meilleurs délais, en général sous 24 heures ouvrées."),
    }),
  };
}
