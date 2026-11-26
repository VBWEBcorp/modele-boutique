"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent, type Consent } from "@/lib/consent";

/**
 * Charge les outils de mesure SELON le consentement :
 * - Plausible : sans cookie, chargé d'office ;
 * - Google Analytics 4 : après accord « mesure d'audience » ;
 * - Pixel Meta : après accord « marketing ».
 * Les identifiants viennent d'Admin > Réglages (passés par le layout serveur).
 */
export default function Analytics({
  googleAnalyticsId,
  metaPixelId,
  plausibleDomain,
}: {
  googleAnalyticsId?: string;
  metaPixelId?: string;
  plausibleDomain?: string;
}) {
  const [consent, setConsent] = useState<Consent | null>(null);

  useEffect(() => {
    setConsent(readConsent());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<Consent | null>).detail;
      if (detail) setConsent(detail);
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  const ga = googleAnalyticsId && /^G-[A-Z0-9]+$/i.test(googleAnalyticsId) ? googleAnalyticsId : "";
  const pixel = metaPixelId && /^\d+$/.test(metaPixelId) ? metaPixelId : "";

  return (
    <>
      {plausibleDomain && (
        <Script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive" />
      )}

      {ga && consent?.analytics && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga}');`}
          </Script>
        </>
      )}

      {pixel && consent?.marketing && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
