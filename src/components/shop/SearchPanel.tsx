"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { routes } from "@/lib/routes";
import { formatPrice } from "@/lib/utils";

interface Hit {
  id: string;
  name: string;
  slug: string;
  price: number;
  priceFrom: boolean;
  image?: { url: string; alt: string };
}

/** Recherche avec suggestions instantanées. Entrée : page de résultats complète. */
export default function SearchPanel() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setHits([]);
      setTotal(0);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = await res.json();
        setHits(data.products || []);
        setTotal(data.total || 0);
      } catch {
        // frappe suivante en cours ou réseau coupé
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  function close() {
    setOpen(false);
    setQ("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Rechercher"
        className="rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-gray-100/70 hover:text-gray-900"
      >
        <Search size={18} />
      </button>

      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Recherche">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={close} />
          <div className="relative mx-auto mt-0 max-w-2xl bg-white p-4 shadow-2xl sm:mt-20 sm:rounded-2xl sm:p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) {
                  router.push(routes.search(q.trim()));
                  close();
                }
              }}
              className="relative"
            >
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
              <input
                ref={input}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher un produit"
                aria-label="Rechercher un produit"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-11 text-[15px] outline-none transition focus:border-gray-300 focus:bg-white focus:ring-2 focus:ring-gray-900/10"
              />
              <button type="button" onClick={close} aria-label="Fermer" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </form>

            {q.trim().length >= 2 && (
              <div className="mt-3">
                {hits.length === 0 ? (
                  <p className="px-1 py-6 text-center text-sm text-gray-400">{loading ? "Recherche..." : `Aucun produit pour « ${q.trim()} »`}</p>
                ) : (
                  <ul className="divide-y divide-gray-50">
                    {hits.map((p) => (
                      <li key={p.id}>
                        <Link href={routes.product(p.slug)} onClick={close} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-gray-50">
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                            {p.image && <Image src={p.image.url} alt="" fill sizes="48px" className="object-cover" />}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{p.name}</span>
                          <span className="text-sm text-gray-500">
                            {p.priceFrom ? "dès " : ""}
                            {formatPrice(p.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {total > hits.length && (
                  <Link
                    href={routes.search(q.trim())}
                    onClick={close}
                    className="mt-2 block rounded-xl py-2.5 text-center text-[13px] font-medium text-gray-600 hover:bg-gray-50"
                  >
                    Voir les {total} résultats
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
