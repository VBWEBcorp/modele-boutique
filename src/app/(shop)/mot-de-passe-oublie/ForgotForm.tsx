"use client";

import Link from "next/link";
import { useState } from "react";
import { routes } from "@/lib/routes";
import { AuthCard, authInput } from "@/components/shop/AuthCard";

export default function ForgotForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (res.ok) setState("sent");
    else {
      setError((await res.json().catch(() => ({}))).error || "Envoi impossible");
      setState("idle");
    }
  }

  return (
    <AuthCard title="Mot de passe oublié" subtitle="Recevez un lien pour en choisir un nouveau.">
      {state === "sent" ? (
        <p className="text-sm leading-relaxed text-gray-600">
          Si un compte existe pour <strong>{email}</strong>, un e-mail vient de partir avec un lien valable une heure.
          Pensez à regarder dans les indésirables.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-gray-700">E-mail du compte</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInput} />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={state === "sending"} className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60">
            {state === "sending" ? "Envoi..." : "Envoyer le lien"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link href={routes.login()} className="text-gray-500 hover:text-gray-900">
          Retour à la connexion
        </Link>
      </p>
    </AuthCard>
  );
}
