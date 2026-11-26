"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { ArrowLeft, ChevronDown, Home, Lock, MapPin, ShoppingBag, Tag, X } from "lucide-react";
import type { Quote } from "@/lib/checkout";
import { routes } from "@/lib/routes";
import { useStripePromise } from "@/lib/stripe-client";
import { formatPrice } from "@/lib/utils";
import { track } from "@/lib/analytics";
import { useCart } from "@/contexts/CartContext";
import MondialRelayPicker from "@/components/shop/MondialRelayPicker";
import type { MondialRelayPoint } from "@/components/shop/MondialRelayWidget";

interface Props {
  prefill: { email: string; name: string; phone: string; street: string; zip: string; city: string; country: string };
  loggedIn: boolean;
  accountOnCheckout: boolean;
  countries: { code: string; name: string }[];
  pickup: { enabled: boolean; brandCode: string };
  returnsDays: number;
}

const input =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-[15px] outline-none transition placeholder:text-gray-400 focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10";
const card = "rounded-2xl border border-gray-100 bg-white p-5 sm:p-6";

export default function CheckoutForm({ prefill, loggedIn, accountOnCheckout, countries, pickup, returnsDays }: Props) {
  const router = useRouter();
  const { ready: cartReady, cart } = useCart();
  const [email, setEmail] = useState(prefill.email);
  const [addr, setAddr] = useState({
    name: prefill.name,
    street: prefill.street,
    zip: prefill.zip,
    city: prefill.city,
    country: prefill.country || countries[0]?.code || "FR",
    phone: prefill.phone,
  });
  const [method, setMethod] = useState<"home" | "pickup">("home");
  const [relay, setRelay] = useState<MondialRelayPoint | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState("");
  const [promoOpen, setPromoOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<{ clientSecret: string; orderNumber: string; total: number } | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const refreshQuote = useCallback(async () => {
    const res = await fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shippingMethod: method, promoCode: promo || undefined, email: email || undefined }),
    });
    if (!res.ok) return;
    const q: Quote = await res.json();
    setQuote(q);
    if (q.promoError) {
      setError(q.promoError);
      setPromo("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method, promo]);

  useEffect(() => {
    refreshQuote();
  }, [refreshQuote, cart.count, cart.subtotal]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (method === "pickup" && !relay) return setError("Choisissez un point relais.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          shippingAddress: addr,
          shippingMethod: method,
          pickupPoint:
            method === "pickup" && relay
              ? {
                  id: relay.ID,
                  name: relay.Nom,
                  street: [relay.Adresse1, relay.Adresse2].filter(Boolean).join(" "),
                  city: relay.Ville,
                  zip: relay.CP,
                  country: relay.Pays || "FR",
                  carrier: "mondialrelay",
                }
              : undefined,
          promoCode: promo || undefined,
          notes: notes || undefined,
          createAccount: createAccount && !loggedIn,
          password: createAccount && !loggedIn ? password : undefined,
          marketingConsent: marketing,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "La commande n'a pas pu être créée.");
        if (data.quote) setQuote(data.quote);
        return;
      }
      setPayment(data);
      track("begin_checkout", {
        value: data.total,
        items: (quote?.lines || []).map((l) => ({ id: l.productId, name: l.name, price: l.unitPrice, quantity: l.quantity })),
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Connexion impossible, vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (cartReady && quote && quote.lines.length === 0 && !payment) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShoppingBag size={44} className="mx-auto mb-4 text-gray-200" aria-hidden />
        <h1 className="text-2xl font-bold text-gray-900">Votre panier est vide</h1>
        <Link href={routes.shop()} className="mt-6 inline-block rounded-xl bg-gray-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gray-800">
          Voir la boutique
        </Link>
      </div>
    );
  }

  const summary = quote && <Summary quote={quote} />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href={routes.cart()} className="mb-6 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
        <ArrowLeft size={16} aria-hidden /> Retour au panier
      </Link>
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-gray-900">Commande</h1>

      {/* Récapitulatif repliable sur mobile */}
      {quote && (
        <div className="mb-6 lg:hidden">
          <button
            type="button"
            onClick={() => setSummaryOpen(!summaryOpen)}
            aria-expanded={summaryOpen}
            className="flex w-full items-center justify-between rounded-2xl bg-gray-50 px-5 py-4 text-sm font-medium text-gray-700"
          >
            <span className="flex items-center gap-2">
              {summaryOpen ? "Masquer" : "Afficher"} le récapitulatif
              <ChevronDown size={16} className={`transition ${summaryOpen ? "rotate-180" : ""}`} aria-hidden />
            </span>
            <span className="text-base font-bold text-gray-900">{formatPrice(quote.total)}</span>
          </button>
          {summaryOpen && <div className="mt-3">{summary}</div>}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {payment ? (
            <PaymentStep payment={payment} email={email} onBack={() => setPayment(null)} />
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate={false}>
              <section className={card} aria-labelledby="contact-title">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="contact-title" className="text-lg font-semibold text-gray-900">
                    Contact
                  </h2>
                  {!loggedIn && (
                    <Link href={routes.login(routes.checkout())} className="text-[13px] font-medium text-gray-500 hover:text-gray-900">
                      Déjà client ? Se connecter
                    </Link>
                  )}
                </div>
                <label className="sr-only" htmlFor="email">E-mail</label>
                <input id="email" type="email" required autoComplete="email" inputMode="email" placeholder="E-mail (pour la confirmation)" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
                <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[13px] text-gray-600">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 accent-gray-900" />
                  Recevoir nos nouveautés et offres par e-mail (désinscription en un clic)
                </label>
              </section>

              {pickup.enabled && (
                <section className={card} aria-labelledby="method-title">
                  <h2 id="method-title" className="mb-4 text-lg font-semibold text-gray-900">
                    Mode de livraison
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
                    {(
                      [
                        { key: "home", icon: Home, label: "À domicile", cost: quote?.shippingOptions.home.cost },
                        { key: "pickup", icon: MapPin, label: "En point relais", cost: quote?.shippingOptions.pickup.cost },
                      ] as const
                    ).map((o) => (
                      <button
                        key={o.key}
                        type="button"
                        role="radio"
                        aria-checked={method === o.key}
                        onClick={() => setMethod(o.key)}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                          method === o.key ? "border-gray-900 bg-gray-50" : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <o.icon size={20} className="text-gray-600" aria-hidden />
                        <span className="flex-1">
                          <span className="block text-sm font-medium text-gray-900">{o.label}</span>
                          <span className="block text-xs text-gray-500">
                            {o.cost === undefined ? "" : o.cost === 0 ? "Offerte" : formatPrice(o.cost)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                  {method === "pickup" && (
                    <div className="mt-4">
                      <MondialRelayPicker brandCode={pickup.brandCode} postCode={addr.zip} value={relay} onSelect={setRelay} />
                    </div>
                  )}
                </section>
              )}

              <section className={card} aria-labelledby="address-title">
                <h2 id="address-title" className="mb-4 text-lg font-semibold text-gray-900">
                  {method === "pickup" ? "Vos coordonnées" : "Adresse de livraison"}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nom complet" className="sm:col-span-2">
                    <input required autoComplete="name" value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} className={input} />
                  </Field>
                  <Field label="Adresse" className="sm:col-span-2">
                    <input required autoComplete="street-address" value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} className={input} />
                  </Field>
                  <Field label="Code postal">
                    <input required autoComplete="postal-code" inputMode="numeric" value={addr.zip} onChange={(e) => setAddr({ ...addr, zip: e.target.value })} className={input} />
                  </Field>
                  <Field label="Ville">
                    <input required autoComplete="address-level2" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className={input} />
                  </Field>
                  {countries.length > 1 && (
                    <Field label="Pays">
                      <select autoComplete="country" value={addr.country} onChange={(e) => setAddr({ ...addr, country: e.target.value })} className={input}>
                        {countries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <Field label="Téléphone (pour le transporteur)" className={countries.length > 1 ? "" : "sm:col-span-2"}>
                    <input type="tel" autoComplete="tel" inputMode="tel" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} className={input} />
                  </Field>
                </div>
                <details className="mt-4 text-sm text-gray-600">
                  <summary className="cursor-pointer select-none font-medium text-gray-700">Ajouter une note à la commande</summary>
                  <textarea rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${input} mt-3`} placeholder="Instructions de livraison, message..." />
                </details>
              </section>

              {accountOnCheckout && !loggedIn && (
                <section className={card}>
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm text-gray-700">
                    <input type="checkbox" checked={createAccount} onChange={(e) => setCreateAccount(e.target.checked)} className="mt-0.5 h-4 w-4 accent-gray-900" />
                    <span>
                      <span className="font-medium text-gray-900">Créer un compte</span> pour suivre mes commandes (facultatif)
                    </span>
                  </label>
                  {createAccount && (
                    <Field label="Mot de passe (8 caractères minimum)" className="mt-3">
                      <input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
                    </Field>
                  )}
                </section>
              )}

              <section className={card}>
                {quote?.promo ? (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <span className="flex items-center gap-2">
                      <Tag size={15} aria-hidden /> Code <strong>{quote.promo.code}</strong> appliqué ({quote.promo.label})
                    </span>
                    <button type="button" aria-label="Retirer le code" onClick={() => { setPromo(""); setPromoInput(""); }} className="p-1 hover:text-emerald-950">
                      <X size={15} />
                    </button>
                  </div>
                ) : promoOpen ? (
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor="promo">Code promo</label>
                    <input id="promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder="Code promo" className={input} autoComplete="off" />
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setPromo(promoInput.trim());
                      }}
                      disabled={!promoInput.trim()}
                      className="rounded-xl border border-gray-200 px-5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      Appliquer
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setPromoOpen(true)} className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900">
                    <Tag size={15} aria-hidden /> J&apos;ai un code promo
                  </button>
                )}
              </section>

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !quote || quote.issues.length > 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-4 text-[15px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
              >
                <Lock size={16} aria-hidden />
                {submitting ? "Préparation du paiement..." : `Continuer vers le paiement${quote ? ` · ${formatPrice(quote.total)}` : ""}`}
              </button>
              <p className="text-center text-[12px] text-gray-400">
                En commandant, vous acceptez nos{" "}
                <Link href={routes.legal("cgv")} className="underline underline-offset-2">conditions générales de vente</Link>. Retours sous {returnsDays} jours.
              </p>
            </form>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">{summary}</div>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-gray-700">{label}</span>
      {children}
    </label>
  );
}

function PaymentStep({ payment, email, onBack }: { payment: { clientSecret: string; orderNumber: string; total: number }; email: string; onBack: () => void }) {
  const { stripePromise, stripeUnavailable } = useStripePromise();
  if (stripeUnavailable) {
    return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Le paiement en ligne n&apos;est pas configuré sur cette boutique.</p>;
  }
  return (
    <section className={card} aria-labelledby="payment-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="payment-title" className="text-lg font-semibold text-gray-900">
          Paiement
        </h2>
        <button type="button" onClick={onBack} className="text-[13px] font-medium text-gray-500 hover:text-gray-900">
          Modifier mes informations
        </button>
      </div>
      <p className="mb-4 text-sm text-gray-500">
        Commande {payment.orderNumber} · confirmation envoyée à {email}
      </p>
      <Elements
        stripe={stripePromise}
        options={{
          clientSecret: payment.clientSecret,
          locale: "fr",
          appearance: {
            theme: "stripe",
            variables: { colorPrimary: "#111827", borderRadius: "12px", fontFamily: "system-ui, -apple-system, sans-serif" },
          },
        }}
      >
        <PayButton orderNumber={payment.orderNumber} total={payment.total} />
      </Elements>
    </section>
  );
}

function PayButton({ orderNumber, total }: { orderNumber: string; total: number }) {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");

  async function pay() {
    if (!stripe || !elements) return;
    setPaying(true);
    setMessage("");
    const returnUrl = `${window.location.origin}${routes.orderConfirmation(orderNumber)}`;
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: "if_required",
    });
    if (error) {
      setMessage(error.message || "Le paiement a été refusé.");
      setPaying(false);
      return;
    }
    router.push(`${routes.orderConfirmation(orderNumber)}&payment_intent=${paymentIntent?.id ?? ""}`);
  }

  return (
    <>
      <PaymentElement options={{ layout: "tabs" }} />
      {message && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </p>
      )}
      <button
        type="button"
        onClick={pay}
        disabled={!stripe || paying}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-4 text-[15px] font-semibold text-white transition hover:bg-gray-800 disabled:opacity-50"
      >
        <Lock size={16} aria-hidden />
        {paying ? "Paiement en cours..." : `Payer ${formatPrice(total)}`}
      </button>
      <p className="mt-3 text-center text-[12px] text-gray-400">Paiement chiffré et traité par Stripe. Nous ne voyons jamais votre numéro de carte.</p>
    </>
  );
}

function Summary({ quote }: { quote: Quote }) {
  return (
    <div className={card}>
      <h2 className="mb-4 text-lg font-semibold text-gray-900">Récapitulatif</h2>
      <ul className="mb-4 space-y-3">
        {quote.lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3">
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-100">
              {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-900 px-1 text-[10px] font-bold text-white">
                {l.quantity}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 block text-sm font-medium text-gray-900">{l.name}</span>
              {l.variant && <span className="block text-xs text-gray-400">{l.variant}</span>}
            </span>
            <span className="text-sm font-medium">{formatPrice(l.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-gray-100 pt-4 text-sm">
        <Row label="Sous-total" value={formatPrice(quote.subtotal)} />
        {quote.discount > 0 && <Row label={`Remise ${quote.promo?.code ?? ""}`} value={`-${formatPrice(quote.discount)}`} accent />}
        <Row label="Livraison" value={quote.shipping === 0 ? "Offerte" : formatPrice(quote.shipping)} />
        <div className="flex items-baseline justify-between border-t border-gray-100 pt-3">
          <dt className="font-semibold text-gray-900">Total</dt>
          <dd className="text-xl font-bold text-gray-900">{formatPrice(quote.total)}</dd>
        </div>
        <p className="text-right text-[12px] text-gray-400">
          {quote.pricesIncludeTax ? `dont ${quote.taxLabel} ${formatPrice(quote.tax)}` : `${quote.taxLabel} incluse : ${formatPrice(quote.tax)}`}
        </p>
      </dl>
      {quote.issues.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          {quote.issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
          <li>
            <Link href={routes.cart()} className="font-medium underline">
              Ajuster mon panier
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className={accent ? "font-medium text-emerald-700" : "text-gray-900"}>{value}</dd>
    </div>
  );
}
