"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import toast from "@/lib/toast";
import JournalEmails from "@/components/admin/JournalEmails";

/**
 * E-mails : un envoi de test qui affiche la vraie réponse de Resend, et le
 * journal de tout ce que la boutique a tenté d'envoyer (commandes, contact,
 * mots de passe), succès comme refus.
 */
export default function AdminEmailsPage() {
  const [to, setTo] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/emails/test")
      .then((r) => r.json())
      .then((d) => d.to && setTo(d.to))
      .catch(() => {});
  }, []);

  async function test(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setResult(null);
    const res = await fetch("/api/emails/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (res.ok) {
      setResult({ ok: true, text: `Envoyé depuis ${data.from}. Vérifiez la boîte de ${to}, indésirables compris.` });
      toast.success("E-mail de test envoyé");
    } else {
      setResult({ ok: false, text: [data.error, data.indice].filter(Boolean).join(" ") || "Envoi refusé" });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">E-mails</h1>
        <p className="mt-0.5 text-sm text-gray-400">Testez l&apos;envoi et retrouvez chaque e-mail parti (ou refusé).</p>
      </div>

      <form onSubmit={test} className="rounded-2xl border border-gray-100 bg-white p-6">
        <h2 className="text-[15px] font-semibold text-gray-900">Tester l&apos;envoi</h2>
        <p className="mt-0.5 text-sm text-gray-400">
          Testez avec une adresse qui n&apos;est PAS celle du compte Resend : c&apos;est le seul moyen de savoir si les clients reçoivent.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800 disabled:opacity-60"
          >
            <Send size={14} /> {sending ? "Envoi..." : "Envoyer un test"}
          </button>
        </div>
        {result && (
          <p className={`mt-3 rounded-xl px-4 py-3 text-sm ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{result.text}</p>
        )}
      </form>

      <JournalEmails />
    </div>
  );
}
