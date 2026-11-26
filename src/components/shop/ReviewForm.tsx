"use client";

import { useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { routes } from "@/lib/routes";
import { toast } from "@/lib/toast";

/** Dépôt d'un avis. Publié après validation dans l'admin (modération). */
export default function ReviewForm({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "login">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return toast.error("Choisissez une note");
    setState("sending");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, rating, title, comment }),
    });
    if (res.status === 401) return setState("login");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState("idle");
      return toast.error(data.error || "Envoi impossible");
    }
    setState("done");
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-gray-700 transition hover:bg-gray-50"
      >
        Donner mon avis
      </button>
    );
  }

  if (state === "done") {
    return <p className="w-full rounded-xl bg-gray-50 p-4 text-sm text-gray-700">Merci ! Votre avis sera publié après relecture.</p>;
  }

  if (state === "login") {
    return (
      <p className="w-full rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
        Connectez-vous pour publier votre avis.{" "}
        <Link href={routes.login(typeof window !== "undefined" ? window.location.pathname : undefined)} className="font-medium underline">
          Se connecter
        </Link>
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="w-full space-y-3 rounded-2xl border border-gray-100 p-5">
      <div className="flex gap-1" role="radiogroup" aria-label="Note">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} sur 5`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
          >
            <Star size={24} className={n <= (hover || rating) ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"} />
          </button>
        ))}
      </div>
      <input
        required
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Titre de votre avis"
        aria-label="Titre de votre avis"
        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
      />
      <textarea
        required
        maxLength={2000}
        rows={4}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Qu'avez-vous pensé du produit ?"
        aria-label="Votre avis"
        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-xl bg-gray-900 px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-gray-800 disabled:opacity-60"
      >
        Publier mon avis
      </button>
    </form>
  );
}
