"use client";

import { useSyncExternalStore } from "react";

/**
 * Notifications éphémères (« Produit ajouté au panier »).
 * Même usage que react-hot-toast (`toast.success`, `toast.error`), sans la
 * dépendance. <Toaster /> est monté une fois dans les Providers.
 */

type Kind = "success" | "error";
interface Item {
  id: number;
  kind: Kind;
  message: string;
}

let items: Item[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function push(kind: Kind, message: string) {
  const id = nextId++;
  items = [...items.slice(-2), { id, kind, message }];
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, kind === "error" ? 5000 : 3000);
}

export const toast = {
  success: (message: string) => push("success", message),
  error: (message: string) => push("error", message),
};

const EMPTY: Item[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => items,
    () => EMPTY
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-1/2 z-[120] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-6 sm:translate-x-0"
    >
      {list.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={`toast-in pointer-events-auto rounded-xl px-4 py-3 text-[13px] font-medium shadow-lg ${
            t.kind === "error" ? "bg-red-600 text-white" : "bg-gray-900 text-white"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

export default toast;
