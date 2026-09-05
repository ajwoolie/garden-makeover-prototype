"use client";

import { formatMoney, type Quote } from "@/lib/pricing";

function Row({ label, low, high, muted = false }: { label: string; low: number; high: number; muted?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between py-1.5 text-sm ${muted ? "text-fog-400" : "text-fog-200"}`}>
      <span>{label}</span>
      <span className="tabular-nums">
        {formatMoney(low)} – {formatMoney(high)}
      </span>
    </div>
  );
}

export function QuotePanel({ quote }: { quote: Quote }) {
  const categories = quote.byCategory.slice().sort((a, b) => b.high - a.high);
  const maxHigh = Math.max(...categories.map((c) => c.high), 1);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-leaf-500/30 bg-gradient-to-br from-ink-850 to-ink-900 p-6">
        <p className="text-xs uppercase tracking-widest text-fog-400">Indicative build cost</p>
        <p className="mt-2 text-4xl font-semibold tabular-nums text-white">
          {formatMoney(quote.totalLow)} <span className="text-fog-400">–</span> {formatMoney(quote.totalHigh)}
        </p>
        <p className="mt-1 text-sm text-fog-400">Incl. design fee, {Math.round(12)}% contingency and GST.</p>
      </div>

      <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-fog-400">Where the money goes</h3>
        <div className="space-y-3">
          {categories.map((c) => (
            <div key={c.category}>
              <div className="flex justify-between text-sm">
                <span>{c.category}</span>
                <span className="tabular-nums text-fog-400">
                  {formatMoney(c.low)} – {formatMoney(c.high)}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-800">
                <div className="h-full rounded-full bg-leaf-500" style={{ width: `${(c.high / maxHigh) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-ink-700 bg-ink-900">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-850 text-xs uppercase tracking-wider text-fog-400">
            <tr>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 text-right font-medium">Qty</th>
              <th className="px-4 py-3 text-right font-medium">Estimate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800">
            {quote.lines.map((line) => (
              <tr key={line.itemId} className="align-top">
                <td className="px-4 py-3">
                  <div className="font-medium text-fog-200">{line.label}</div>
                  {line.reason && <div className="mt-0.5 text-xs text-fog-400">{line.reason}</div>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-fog-400">
                  {line.quantity} {line.unit}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  {formatMoney(line.low)} – {formatMoney(line.high)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
        <Row label="Works subtotal" low={quote.subtotalLow} high={quote.subtotalHigh} />
        <Row label="Design & documentation" low={quote.designFeeLow} high={quote.designFeeHigh} muted />
        <Row label="Contingency" low={quote.contingencyLow} high={quote.contingencyHigh} muted />
        <Row label="GST" low={quote.gstLow} high={quote.gstHigh} muted />
        <div className="mt-3 border-t border-ink-700 pt-3">
          <Row label="Total" low={quote.totalLow} high={quote.totalHigh} />
        </div>
      </div>

      {quote.permitFlags.length > 0 && (
        <div className="rounded-2xl border border-clay-400/30 bg-clay-400/5 p-5">
          <h3 className="text-sm font-semibold text-clay-400">Licensing & permits to check</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-fog-400">
            {quote.permitFlags.map((flag) => (
              <li key={flag}>• {flag}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs leading-relaxed text-fog-400">
        This is an indicative estimate generated from a photo, not a fixed-price quote. Actual cost depends on slope,
        soil, drainage, buried services, access and material selection, and should be confirmed by a licensed
        landscaper on site.
      </p>
    </div>
  );
}
