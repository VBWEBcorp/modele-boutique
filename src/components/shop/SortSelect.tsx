"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SORTS, type SortKey } from "@/lib/catalog-sorts";

/** Tri du catalogue : met à jour l'adresse (?tri=), la page se recalcule côté serveur. */
export default function SortSelect({ value }: { value: SortKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <label className="flex items-center gap-2 text-[13px] text-gray-500">
      <span className="sr-only sm:not-sr-only">Trier par</span>
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          if (e.target.value === "nouveautes") next.delete("tri");
          else next.set("tri", e.target.value);
          next.delete("page");
          const qs = next.toString();
          router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        }}
        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13px] font-medium text-gray-700 outline-none focus:border-gray-300 focus:ring-2 focus:ring-gray-900/10"
      >
        {SORTS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}
