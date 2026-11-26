"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { routes } from "@/lib/routes";
import { AuthCard, authInput } from "@/components/shop/AuthCard";

export default function ResetForm() {
  const token = useSearchParams().get("token") || "";
  const [valid, setValid] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return setValid(false);
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => setValid(Boolean(d.valid)))
      .catch(() => setValid(false));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Enregistrement impossible");
      setSaving(false);
      return;
    }
    // Connexion directe avec le nouveau mot de passe.
    await signIn("credentials", { email: data.email, password, redirect: false });
    window.location.assign(routes.account());
  }

  return (
    <AuthCard title="Nouveau mot de passe">
      {valid === false ? (
        <p className="text-sm text-gray-600">
          Ce lien n&apos;est plus valable.{" "}
          <Link href={routes.forgotPassword()} className="font-semibold text-gray-900 underline">
            Demander un nouveau lien
          </Link>
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-gray-700">Nouveau mot de passe (8 caractères minimum)</span>
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={saving || valid === null} className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60">
            {saving ? "Enregistrement..." : "Enregistrer et me connecter"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
