import { Star } from "lucide-react";
import type { ReviewSummary } from "@/lib/catalog";
import { formatDay } from "@/lib/utils";
import ReviewForm from "./ReviewForm";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value.toFixed(1).replace(".", ",")} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          aria-hidden
          className={i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}
        />
      ))}
    </span>
  );
}

/** Avis approuvés, dans le HTML servi : Google les lit sans exécuter de JavaScript. */
export default function ProductReviews({ productId, summary }: { productId: string; summary: ReviewSummary }) {
  return (
    <section id="avis" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6" aria-labelledby="reviews-title">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="reviews-title" className="text-xl font-bold text-gray-900">
            Avis clients
          </h2>
          {summary.count > 0 ? (
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
              <Stars value={summary.average} size={16} />
              <span>
                {summary.average.toFixed(1).replace(".", ",")} sur 5 · {summary.count} avis
              </span>
            </div>
          ) : (
            <p className="mt-1 text-sm text-gray-500">Soyez le premier à donner votre avis.</p>
          )}
        </div>
        <ReviewForm productId={productId} />
      </div>

      {summary.reviews.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {summary.reviews.map((r) => (
            <li key={r.id} className="rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} />
                <time dateTime={r.date} className="text-xs text-gray-400">
                  {formatDay(r.date)}
                </time>
              </div>
              <p className="mt-3 text-[15px] font-semibold text-gray-900">{r.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{r.comment}</p>
              <p className="mt-3 text-xs text-gray-400">
                {r.author}
                {r.verified && <span className="ml-2 font-medium text-emerald-600">Achat vérifié</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
