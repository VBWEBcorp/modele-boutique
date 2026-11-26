"use client";

/**
 * Consentement cookies (RGPD). Stocké dans localStorage, diffusé par un
 * événement pour que les scripts de mesure se chargent dès l'acceptation,
 * sans recharger la page.
 */

export type Consent = { necessary: true; analytics: boolean; marketing: boolean; at: string };

const KEY = "cookie_consent";
export const CONSENT_EVENT = "cookie-consent-change";

export function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const consent: Consent = { necessary: true, ...choice, at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(consent));
  } catch {
    // navigation privée : le choix vaut pour la page en cours
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }));
}

/** Rouvre le bandeau (lien « Gérer les cookies » du pied de page). */
export function reopenConsent() {
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}
