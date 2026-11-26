"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { routes } from "@/lib/routes";
import { AuthCard, authInput } from "@/components/shop/AuthCard";

/** Destination après connexion : un chemin interne uniquement (pas de redirection ouverte). */
function safeRedirect(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : routes.account();
}

export default function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setLoading(false);
      setError("E-mail ou mot de passe incorrect.");
      return;
    }
    // Rechargement complet : le panier invité est fusionné et la session lue partout.
    window.location.assign(safeRedirect(params.get("redirect")));
  }

  return (
    <AuthCard title="Content de vous revoir" subtitle="Connectez-vous pour retrouver vos commandes et vos favoris.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-gray-700">E-mail</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={authInput} />
        </label>
        <label className="block">
          <span className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-gray-700">
            Mot de passe
            <Link href={routes.forgotPassword()} className="font-normal text-gray-500 hover:text-gray-900">
              Mot de passe oublié ?
            </Link>
          </span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60">
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        Pas encore de compte ?{" "}
        <Link href={routes.register()} className="font-semibold text-gray-900 hover:underline">
          Créer un compte
        </Link>
      </p>
      <p className="mt-2 text-center text-[13px] text-gray-400">Le compte est facultatif : vous pouvez commander sans.</p>
    </AuthCard>
  );
}
