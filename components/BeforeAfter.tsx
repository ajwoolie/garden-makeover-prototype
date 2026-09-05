"use client";

import { useState } from "react";

/** Drag-to-reveal comparison between the homeowner's photo and the render. */
export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const [reveal, setReveal] = useState(55);

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900">
        <img src={after} alt="AI makeover render" className="block w-full select-none" draggable={false} />

        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}>
          <img src={before} alt="Backyard as it is today" className="h-full w-full object-cover" draggable={false} />
        </div>

        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-leaf-400" style={{ left: `${reveal}%` }} />

        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-ink-950/80 px-3 py-1 text-xs font-medium text-fog-400">
          Before
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-leaf-500/90 px-3 py-1 text-xs font-medium text-ink-950">
          After
        </span>
      </div>

      <input
        aria-label="Reveal the original photo"
        type="range"
        min={0}
        max={100}
        value={reveal}
        onChange={(e) => setReveal(Number(e.target.value))}
        className="reveal-range h-11 w-full"
      />
    </div>
  );
}
