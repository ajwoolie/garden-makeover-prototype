# Backyard Makeover Studio

An add-on module prototype: a homeowner uploads a photo of their backyard, picks a
Pinterest-style look, and gets back an AI render of the made-over yard alongside an
itemised, indicative build quote.

## How it works

```
photo ──► /api/analyze ──► Claude (vision, structured output)
                            └─► scope of works (catalog ids + quantities)
                                 └─► lib/pricing.ts ──► itemised quote range
      └──► /api/render  ──► image provider (image-to-image) ──► before/after
```

Two passes, deliberately separated:

1. **Scope pass** (`lib/scope.ts`) — Claude reads the photo and returns a *structured*
   scope: zones with areas, line items drawn only from the rate card, quantities in
   the right units, plus assumptions and risks. Every returned item id is validated
   against the catalog before it reaches the estimator, so the model can't invent a
   price.
2. **Render pass** (`lib/render.ts`) — the same photo plus a viewpoint-preserving
   prompt goes to an image-to-image model. The provider is pluggable.

The quote itself is deterministic code, not a model guess (`lib/pricing.ts`): a rate
card of supply-and-install ranges, multiplied by region × build tier × site access ×
style cost index, then design fee, contingency and GST on top. That keeps estimates
auditable and lets you tune pricing without touching prompts.

## Running it

```bash
npm install
cp .env.example .env.local   # optional — it runs without any keys
npm run dev
```

With no keys set the whole flow still works end to end: the scope comes from the
style preset and your declared area, and the "render" is the original photo. That's
enough to demo the UX and to develop the pricing engine offline.

To make it real, set `ANTHROPIC_API_KEY` (photo-grounded scope) and pick an
`IMAGE_PROVIDER` (`gemini`, `openai` or `replicate`) with its key — see
`.env.example`.

## Styles

Six presets in `lib/styles.ts`, each with a moodboard, a render-prompt fragment,
signature catalog items and a cost index: Modern Minimal, Mediterranean Courtyard,
Native Cottage, Japanese Zen, Coastal Entertainer, Family Lawn & Play. Adding a
style is a single object — no other file needs to change.

## Pricing

`lib/pricing.ts` holds the rate card (AUD, ex-GST, supply + install) across six
categories, plus the region / tier / access modifiers. Items that typically need a
licensed trade or a permit carry a `notes` field, which surfaces in the UI as a
"licensing & permits to check" panel.

Every number the app shows is a **range**, and the UI says plainly that this is an
indicative estimate rather than a fixed-price quote.

## What this prototype does not do yet

- No persistence — nothing is stored, each session is in-memory.
- No auth, rate limiting or spend caps on the image provider.
- Photos are sent to the configured providers as base64; there is no consent screen
  or retention policy yet. Both are needed before this goes near real customers.
- Areas are estimated from a single photo. A second photo or a plan would tighten
  the quantities considerably.
- The rate card is benchmarked, not sourced from your suppliers — replace it with
  real numbers before quoting anyone.
