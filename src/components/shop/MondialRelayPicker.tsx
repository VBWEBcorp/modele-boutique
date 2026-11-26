"use client";

import { useEffect, useState } from "react";
import { Check, MapPin, X } from "lucide-react";
import MondialRelayWidget, { MondialRelayPoint } from "./MondialRelayWidget";

interface Props {
  brandCode: string;
  postCode?: string;
  value: MondialRelayPoint | null;
  onSelect: (point: MondialRelayPoint) => void;
}

/**
 * Sélecteur de point relais « comme les vrais sites » : on n'affiche pas le
 * widget brut (moche + déborde sur mobile). À la place :
 *  - un bouton clair quand rien n'est choisi,
 *  - une carte de confirmation lisible une fois le point sélectionné,
 *  - le widget Mondial Relay ouvert dans une modale (plein écran sur mobile).
 * Le widget n'est monté que quand la modale est ouverte (chargement à la demande).
 */
export default function MondialRelayPicker({
  brandCode,
  postCode,
  value,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);

  // Verrouille le scroll de la page quand la modale est ouverte.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Fermeture à la touche Échap.
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <div>
      {value ? (
        // ── État sélectionné : carte de confirmation lisible ──────────────
        <div className="flex items-start gap-4 rounded-xl border border-gray-900 bg-gray-50 px-4 py-4 sm:px-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-gray-700">
            <MapPin size={16} />
          </span>
          <div className="flex-1 min-w-0 text-[13px] leading-relaxed">
            <p className="text-[15px] font-semibold text-gray-900">{value.Nom}</p>
            <p className="text-gray-600 mt-0.5">
              {value.Adresse1}
              {value.Adresse2 ? `, ${value.Adresse2}` : ""}
            </p>
            <p className="text-gray-600">
              {value.CP} {value.Ville}
            </p>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-2 text-[13px] font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
            >
              Changer de point relais
            </button>
          </div>
          <Check size={16} className="mt-1 shrink-0 text-emerald-600" />
        </div>
      ) : (
        // ── État vide : bouton d'ouverture ────────────────────────────────
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-6 text-[14px] font-medium text-gray-700 transition hover:border-gray-400 hover:bg-gray-100"
        >
          <MapPin size={18} />
          Choisir un point relais
        </button>
      )}

      {/* ── Modale ──────────────────────────────────────────────────────── */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="fixed inset-0 z-[90] flex items-stretch sm:items-center justify-center sm:p-6 pointer-events-none">
            <div
              role="dialog"
              aria-modal="true"
              className="pointer-events-auto flex h-full w-full flex-col bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl"
            >
              <div className="flex shrink-0 items-start justify-between border-b border-gray-100 px-5 pb-5 pt-6 sm:px-7">
                <div>
                  <p className="mb-1 text-[12px] font-semibold uppercase tracking-widest text-gray-400">
                    Retrait
                  </p>
                  <h2 className="text-xl font-bold text-gray-900">
                    Choisissez votre point relais
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="-mr-2 -mt-1 p-2 text-gray-400 transition hover:text-gray-900"
                  aria-label="Fermer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
                <MondialRelayWidget
                  brandCode={brandCode}
                  postCode={postCode}
                  onSelect={(p) => {
                    onSelect(p);
                    setOpen(false);
                  }}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
