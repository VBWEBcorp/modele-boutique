"use client";

import { useState } from "react";
import { Check, Send } from "lucide-react";

const input =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10";

/** Formulaire de contact : envoi par /api/contact (Resend), sans service tiers. */
export default function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          subject: data.subject || undefined,
          orderNumber: data.orderNumber || undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Envoi impossible");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Envoi impossible");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="py-10 text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Check size={22} aria-hidden />
        </span>
        <p className="text-lg font-semibold text-gray-900">Message envoyé</p>
        <p className="mt-1 text-sm text-gray-500">Un accusé de réception vient de partir vers votre boîte e-mail.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-700">Nom</span>
          <input name="name" required autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-700">E-mail</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-700">Sujet</span>
          <input name="subject" className={input} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-700">N° de commande (si besoin)</span>
          <input name="orderNumber" placeholder="CMD-..." className={input} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium text-gray-700">Message</span>
        <textarea name="message" required minLength={10} rows={6} className={input} />
      </label>
      {/* Pot de miel : masqué aux humains et aux lecteurs d'écran. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Société
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        <Send size={15} aria-hidden />
        {state === "sending" ? "Envoi..." : "Envoyer"}
      </button>
    </form>
  );
}
