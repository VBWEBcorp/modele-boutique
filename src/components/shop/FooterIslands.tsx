"use client";

import { reopenConsent } from "@/lib/consent";

/** Le consentement doit pouvoir être retiré aussi facilement qu'il a été donné. */
export function ManageCookiesButton() {
  return (
    <button type="button" onClick={reopenConsent} className="underline-offset-2 transition hover:text-gray-300 hover:underline">
      Gérer les cookies
    </button>
  );
}
