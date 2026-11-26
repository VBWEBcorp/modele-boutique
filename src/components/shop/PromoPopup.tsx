"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { PopupData } from "@/lib/marketing";

const DISMISSED_KEY = "promo_popup_dismissed";

/**
 * Pop-up promotionnelle (Admin > Marketing). Les données arrivent du serveur :
 * aucune requête au chargement. Une fois fermée, elle ne revient pas de la
 * session. L'aperçu de l'admin doit utiliser CE composant, jamais une copie.
 */
export default function PromoPopup({ popup, preview = false }: { popup: PopupData; preview?: boolean }) {
  const [visible, setVisible] = useState(preview);

  useEffect(() => {
    if (preview) return;
    try {
      if (sessionStorage.getItem(DISMISSED_KEY)) return;
    } catch {
      // stockage bloqué : on affiche quand même, une fois
    }
    const t = setTimeout(() => setVisible(true), Math.max(0, popup.delay) * 1000);
    return () => clearTimeout(t);
  }, [popup.delay, preview]);

  useEffect(() => {
    if (!visible || preview) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function close() {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {}
  }

  if (!visible) return null;

  const box = (
    <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
      <button
        type="button"
        onClick={close}
        aria-label="Fermer"
        className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-500 shadow-sm backdrop-blur transition hover:text-gray-900"
      >
        <X size={16} />
      </button>
      {popup.image && (
        <div className="relative h-52 w-full">
          <Image src={popup.image} alt="" fill sizes="448px" className="object-cover" />
        </div>
      )}
      <div className="p-7 text-center">
        <h2 className="mb-2 text-2xl font-bold text-gray-900">{popup.title}</h2>
        <p className="mb-6 text-sm leading-relaxed text-gray-500">{popup.description}</p>
        <Link
          href={popup.buttonUrl}
          onClick={close}
          className="block w-full rounded-xl bg-gray-900 py-3.5 text-center text-[15px] font-semibold text-white transition-colors hover:bg-gray-800"
        >
          {popup.buttonText}
        </Link>
        <button type="button" onClick={close} className="mt-3 text-[13px] text-gray-400 transition hover:text-gray-600">
          Non merci
        </button>
      </div>
    </div>
  );

  if (preview) return box;

  return (
    <div role="dialog" aria-modal="true" aria-label={popup.title} className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={close} />
      {box}
    </div>
  );
}
