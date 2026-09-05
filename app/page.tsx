"use client";

import { useCallback, useRef, useState } from "react";
import { BeforeAfter } from "@/components/BeforeAfter";
import { QuotePanel } from "@/components/QuotePanel";
import { ACCESS, REGIONS, TIERS, type AccessId, type Quote, type RegionId, type TierId } from "@/lib/pricing";
import { STYLE_PRESETS, type StyleId } from "@/lib/styles";

interface Analysis {
  observations: string[];
  estimated_area_m2: number;
  area_confidence: string;
  zones: { name: string; description: string; approx_area_m2: number }[];
  scope: { item_id: string; label: string; quantity: number; reason: string }[];
  render_prompt: string;
  assumptions: string[];
  risks: string[];
}

type Stage = "idle" | "analysing" | "rendering" | "done";

const MAX_BYTES = 10 * 1024 * 1024;

export default function Page() {
  const [photo, setPhoto] = useState<{ dataUrl: string; base64: string; mediaType: string } | null>(null);
  const [styleId, setStyleId] = useState<StyleId>("modern-minimal");
  const [tier, setTier] = useState<TierId>("standard");
  const [region, setRegion] = useState<RegionId>("metro");
  const [access, setAccess] = useState<AccessId>("moderate");
  const [areaM2, setAreaM2] = useState("");
  const [notes, setNotes] = useState("");

  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [renders, setRenders] = useState<string[]>([]);
  const [activeRender, setActiveRender] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);

  const fileInput = useRef<HTMLInputElement>(null);

  const loadFile = useCallback((file: File) => {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please use a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That photo is over 10 MB. Try a smaller one.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setPhoto({ dataUrl, base64: dataUrl.split(",")[1] ?? "", mediaType: file.type });
      setAnalysis(null);
      setQuote(null);
      setRenders([]);
      setStage("idle");
    };
    reader.readAsDataURL(file);
  }, []);

  async function run() {
    if (!photo) return;
    setError(null);
    setWarnings([]);
    setStage("analysing");
    setAnalysis(null);
    setQuote(null);
    setRenders([]);

    try {
      const analyseRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          imageBase64: photo.base64,
          mediaType: photo.mediaType,
          styleId,
          tier,
          region,
          access,
          areaM2: areaM2 ? Number(areaM2) : undefined,
          notes: notes || undefined,
        }),
      });
      const analysed = await analyseRes.json();
      if (!analyseRes.ok) throw new Error(analysed.error ?? "Analysis failed.");

      setAnalysis(analysed.analysis);
      setQuote(analysed.quote);
      if (analysed.mockedAnalysis) {
        setWarnings((w) => [...w, "Preview scope: ANTHROPIC_API_KEY is not set, so the scope came from the style preset rather than your photo."]);
      }

      setStage("rendering");
      const renderRes = await fetch("/api/render", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          imageBase64: photo.base64,
          mediaType: photo.mediaType,
          prompt: analysed.analysis.render_prompt,
          variations: 2,
        }),
      });
      const rendered = await renderRes.json();
      if (!renderRes.ok) throw new Error(rendered.error ?? "Render failed.");

      setRenders(rendered.images);
      setActiveRender(0);
      if (rendered.note) setWarnings((w) => [...w, rendered.note]);
      setStage("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStage(analysis ? "done" : "idle");
    }
  }

  const busy = stage === "analysing" || stage === "rendering";

  return (
    <main className="mx-auto max-w-[1400px] px-6 py-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-ink-800 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-leaf-400">Add-on module</p>
          <h1 className="mt-1 text-3xl font-semibold text-white">Backyard Makeover Studio</h1>
          <p className="mt-1 max-w-xl text-sm text-fog-400">
            Upload a photo of the yard, choose a look, and get a photo-grounded scope of works with an indicative build
            range.
          </p>
        </div>
        <button
          onClick={run}
          disabled={!photo || busy}
          className="rounded-xl bg-leaf-500 px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-leaf-400 disabled:cursor-not-allowed disabled:bg-ink-700 disabled:text-fog-400"
        >
          {stage === "analysing" ? "Reading the photo…" : stage === "rendering" ? "Rendering the makeover…" : "Generate makeover & quote"}
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)_400px]">
        {/* ---- Controls ---- */}
        <section className="space-y-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) loadFile(file);
            }}
            onClick={() => fileInput.current?.click()}
            className="cursor-pointer rounded-2xl border border-dashed border-ink-600 bg-ink-900 p-4 transition hover:border-leaf-500"
          >
            {photo ? (
              <img src={photo.dataUrl} alt="Your backyard" className="w-full rounded-xl" />
            ) : (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-fog-200">Drop a backyard photo here</p>
                <p className="mt-1 text-xs text-fog-400">JPEG, PNG or WebP · up to 10 MB · shoot from the back door</p>
              </div>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) loadFile(file);
              }}
            />
          </div>

          <Field label="Style">
            <div className="grid grid-cols-2 gap-2">
              {STYLE_PRESETS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyleId(s.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    styleId === s.id ? "border-leaf-500 bg-leaf-500/10" : "border-ink-700 bg-ink-900 hover:border-ink-600"
                  }`}
                >
                  <span
                    className="mb-2 block h-6 w-full rounded-md"
                    style={{ background: `linear-gradient(120deg, ${s.swatch[0]}, ${s.swatch[1]})` }}
                  />
                  <span className="block text-sm font-medium text-fog-200">{s.name}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-fog-400">{s.blurb}</span>
                </button>
              ))}
            </div>
          </Field>

          <Field label="Build tier">
            <Select value={tier} onChange={(v) => setTier(v as TierId)}>
              {Object.entries(TIERS).map(([id, t]) => (
                <option key={id} value={id}>
                  {t.label} — {t.blurb}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Region">
              <Select value={region} onChange={(v) => setRegion(v as RegionId)}>
                {Object.entries(REGIONS).map(([id, r]) => (
                  <option key={id} value={id}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Site access">
              <Select value={access} onChange={(v) => setAccess(v as AccessId)}>
                {Object.entries(ACCESS).map(([id, a]) => (
                  <option key={id} value={id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Yard area (m², optional)">
            <input
              value={areaM2}
              onChange={(e) => setAreaM2(e.target.value.replace(/[^0-9.]/g, ""))}
              inputMode="decimal"
              placeholder="e.g. 85"
              className="w-full rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-sm outline-none focus:border-leaf-500"
            />
          </Field>

          <Field label="Anything we should know?">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Dog, north-facing, clay soil, keep the lemon tree…"
              className="w-full resize-none rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-sm outline-none focus:border-leaf-500"
            />
          </Field>
        </section>

        {/* ---- Canvas ---- */}
        <section className="space-y-5">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>
          )}
          {warnings.map((w) => (
            <div key={w} className="rounded-xl border border-clay-400/30 bg-clay-400/10 px-4 py-3 text-sm text-clay-400">
              {w}
            </div>
          ))}

          {busy && (
            <div className="rounded-2xl border border-ink-700 bg-ink-900 p-10 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-ink-700 border-t-leaf-400" />
              <p className="mt-4 text-sm text-fog-400">
                {stage === "analysing" ? "Measuring zones and building the scope of works…" : "Painting the new backyard…"}
              </p>
            </div>
          )}

          {photo && renders.length > 0 && (
            <>
              <BeforeAfter before={photo.dataUrl} after={renders[activeRender]} />
              {renders.length > 1 && (
                <div className="flex gap-2">
                  {renders.map((src, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveRender(i)}
                      className={`overflow-hidden rounded-lg border-2 ${i === activeRender ? "border-leaf-500" : "border-ink-700"}`}
                    >
                      <img src={src} alt={`Variation ${i + 1}`} className="h-16 w-24 object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {photo && renders.length === 0 && !busy && (
            <div className="rounded-2xl border border-ink-700 bg-ink-900 p-10 text-center text-sm text-fog-400">
              Your makeover will appear here.
            </div>
          )}

          {analysis && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card title={`Zones · ~${analysis.estimated_area_m2} m² (${analysis.area_confidence} confidence)`}>
                <ul className="space-y-2">
                  {analysis.zones.map((z) => (
                    <li key={z.name}>
                      <span className="text-fog-200">{z.name}</span>{" "}
                      <span className="tabular-nums text-fog-400">~{z.approx_area_m2} m²</span>
                      <p className="text-xs text-fog-400">{z.description}</p>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card title="What we saw">
                <ul className="space-y-1.5">
                  {analysis.observations.map((o) => (
                    <li key={o}>• {o}</li>
                  ))}
                </ul>
              </Card>
              <Card title="Assumptions">
                <ul className="space-y-1.5">
                  {analysis.assumptions.map((a) => (
                    <li key={a}>• {a}</li>
                  ))}
                </ul>
              </Card>
              <Card title="What could move the price">
                <ul className="space-y-1.5">
                  {analysis.risks.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </section>

        {/* ---- Quote ---- */}
        <section>
          {quote ? (
            <QuotePanel quote={quote} />
          ) : (
            <div className="rounded-2xl border border-ink-700 bg-ink-900 p-10 text-center text-sm text-fog-400">
              The estimate breakdown lands here once we&rsquo;ve read the photo.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-fog-400">{label}</span>
      {children}
    </label>
  );
}

function Select({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-sm outline-none focus:border-leaf-500"
    >
      {children}
    </select>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5 text-sm text-fog-400">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-fog-200">{title}</h3>
      {children}
    </div>
  );
}
