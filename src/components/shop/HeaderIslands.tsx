"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

/** Fond flouté dès qu'on fait défiler la page. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled ? "border-b border-gray-200/50 bg-white/80 shadow-sm shadow-gray-100/50 backdrop-blur-xl" : "border-b border-transparent bg-transparent"
      }`}
    >
      {children}
    </header>
  );
}

export function CartButton() {
  const { cart, openCart } = useCart();
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Panier, ${cart.count} article${cart.count > 1 ? "s" : ""}`}
      className="relative rounded-xl p-2.5 text-gray-500 transition-colors hover:bg-gray-100/70 hover:text-gray-900"
    >
      <ShoppingBag size={18} />
      {cart.count > 0 && (
        <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gray-900 px-1 text-[9px] font-bold text-white">
          {cart.count > 99 ? "99" : cart.count}
        </span>
      )}
    </button>
  );
}

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        className="-ml-2 p-2 text-gray-600 transition hover:text-gray-900 lg:hidden"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      {open && (
        <nav id="mobile-menu" aria-label="Menu principal" className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-white px-4 py-5 lg:hidden">
          <ul className="space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="block rounded-xl px-3 py-3 text-[16px] font-medium text-gray-800 transition hover:bg-gray-50"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
