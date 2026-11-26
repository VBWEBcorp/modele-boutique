import { getSettings } from "./settings";

/**
 * Adresse interne qui reçoit les notifications de la boutique (commandes
 * payées, messages du formulaire de contact).
 *
 * Ordre volontaire : Admin > Réglages > E-mail de contact, puis
 * CONTACT_TO_EMAIL, puis ADMIN_EMAIL. La base passe avant l'environnement :
 * une variable d'hébergement héritée d'un autre site ne doit pas pouvoir
 * détourner les notifications.
 */
export async function getNotificationEmail(): Promise<string> {
  const settings = await getSettings();
  return (
    settings.contact.email ||
    process.env.CONTACT_TO_EMAIL ||
    process.env.ADMIN_EMAIL ||
    ""
  );
}
