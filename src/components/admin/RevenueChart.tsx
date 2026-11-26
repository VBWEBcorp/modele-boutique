"use client";

import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/utils";

/**
 * Courbe du chiffre d'affaires en SVG pur : remplace recharts (38 paquets)
 * pour un seul graphique. Grille légère, aire en dégradé, infobulle au survol.
 */
export default function RevenueChart({ data }: { data: { date: string; revenue: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 260;
  const pad = { l: 56, r: 12, t: 12, b: 26 };

  const { points, max, ticks } = useMemo(() => {
    const maxValue = Math.max(1, ...data.map((d) => d.revenue));
    // Échelle arrondie : 4 graduations lisibles.
    const step = Math.pow(10, Math.floor(Math.log10(maxValue / 4)));
    const nice = Math.ceil(maxValue / 4 / step) * step * 4;
    const n = Math.max(1, data.length - 1);
    return {
      max: nice,
      ticks: [0, 1, 2, 3, 4].map((i) => (nice / 4) * i),
      points: data.map((d, i) => ({
        x: pad.l + ((W - pad.l - pad.r) * i) / n,
        y: pad.t + (H - pad.t - pad.b) * (1 - d.revenue / nice),
      })),
    };
  }, [data, pad.l, pad.r, pad.t, pad.b]);

  if (data.length === 0) return null;
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${points[points.length - 1].x},${H - pad.b} L${points[0].x},${H - pad.b} Z`;
  const labelEvery = Math.max(1, Math.ceil(data.length / 7));
  const fmtDay = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <div className="relative h-full w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" preserveAspectRatio="none" role="img" aria-label="Chiffre d'affaires par jour">
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#111827" stopOpacity={0.1} />
            <stop offset="95%" stopColor="#111827" stopOpacity={0} />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = pad.t + (H - pad.t - pad.b) * (1 - t / max);
          return (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="#f3f4f6" strokeDasharray="3 3" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af">
                {Math.round(t / 100)}€
              </text>
            </g>
          );
        })}
        {data.map((d, i) =>
          i % labelEvery === 0 || i === data.length - 1 ? (
            <text key={d.date} x={points[i].x} y={H - 6} textAnchor="middle" fontSize={11} fill="#9ca3af">
              {fmtDay(d.date)}
            </text>
          ) : null
        )}
        <path d={area} fill="url(#revenue-fill)" />
        <path d={line} fill="none" stroke="#111827" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        {hover !== null && (
          <>
            <line x1={points[hover].x} x2={points[hover].x} y1={pad.t} y2={H - pad.b} stroke="#e5e7eb" />
            <circle cx={points[hover].x} cy={points[hover].y} r={4} fill="#111827" />
          </>
        )}
        {points.map((p, i) => (
          <rect
            key={i}
            x={p.x - (W - pad.l - pad.r) / Math.max(1, data.length) / 2}
            y={pad.t}
            width={(W - pad.l - pad.r) / Math.max(1, data.length)}
            height={H - pad.t - pad.b}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13px] shadow-md"
          style={{ left: `clamp(0px, calc(${(points[hover].x / W) * 100}% - 60px), calc(100% - 130px))` }}
        >
          <p className="text-gray-400">{new Date(data[hover].date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
          <p className="font-semibold text-gray-900">{formatPrice(data[hover].revenue)}</p>
        </div>
      )}
    </div>
  );
}
