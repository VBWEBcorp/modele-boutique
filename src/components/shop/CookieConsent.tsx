"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CONSENT_EVENT, readConsent, saveConsent } from "@/lib/consent";
import { routes } from "@/lib/routes";

/**
 * Bandeau de consentement. « Refuser » est aussi visible que « Accepter »
 * (exigence de la CNIL), et le choix se rouvre depuis le pied de page.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!readConsent()) {
      const t = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const onChange = (e: Event) => {
      if ((e as CustomEvent).detail === null) {
        const current = readConsent();
        setAnalytics(Boolean(current?.analytics));
        setMarketing(Boolean(current?.marketing));
        setDetails(true);
        setVisible(true);
      }
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  function decide(choice: { analytics: boolean; marketing: boolean }) {
    saveConsent(choice);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div role="dialog" aria-label="Gestion des cookies" className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-6">
      <div className="mx-auto max-w-2xl rounded-2xl border border-gray-100 bg-white p-5 shadow-2xl">
        <p className="text-[15px] font-semibold text-gray-900">Nous respectons votre vie privée</p>
        <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
          Les cookies nécessaires font fonctionner le panier et votre compte. Avec votre accord, nous mesurons aussi
          l&apos;audience et la performance de nos publicités.{" "}
          <Link href={routes.legal("confidentialite")} className="underline underline-offset-2 hover:text-gray-700">
            En savoir plus
          </Link>
        </p>

        {details && (
          <div className="mt-4 space-y-2">
            {[
              { label: "Nécessaires", hint: "Panier, connexion, sécurité", checked: true, disabled: true, set: () => {} },
              { label: "Mesure d'audience", hint: "Google Analytics", checked: analytics, disabled: false, set: setAnalytics },
              { label: "Marketing", hint: "Pixel Meta, publicités", checked: marketing, disabled: false, set: setMarketing },
            ].map((row) => (
              <label key={row.label} className="flex cursor-pointer items-center justify-between rounded-xl bg-gray-50 p-3">
                <span>
                  <span className="block text-[13px] font-medium text-gray-700">{row.label}</span>
                  <span className="block text-[11px] text-gray-400">{row.hint}</span>
                </span>
                <input
                  type="checkbox"
                  checked={row.checked}
                  disabled={row.disabled}
                  onChange={(e) => row.set(e.target.checked)}
                  className="h-4 w-4 accent-gray-900"
                />
              </label>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <button
            onClick={() => decide({ analytics: false, marketing: false })}
            className="rounded-xl border border-gray-200 py-2.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:flex-1"
          >
            Tout refuser
          </button>
          <button
            onClick={() => decide({ analytics: true, marketing: true })}
            className="rounded-xl bg-gray-900 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-gray-800 sm:flex-1"
          >
            Tout accepter
          </button>
          <button
            onClick={() => (details ? decide({ analytics, marketing }) : setDetails(true))}
            className="col-span-2 py-2 text-[13px] text-gray-500 transition hover:text-gray-800 sm:px-3"
          >
            {details ? "Enregistrer mes choix" : "Personnaliser"}
          </button>
        </div>
      </div>
    </div>
  );
}
