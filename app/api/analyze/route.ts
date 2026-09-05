import { NextResponse } from "next/server";
import { analyzePhoto } from "@/lib/scope";
import { buildQuote, type AccessId, type RegionId, type TierId, REGIONS, TIERS, ACCESS } from "@/lib/pricing";
import { STYLE_BY_ID, type StyleId } from "@/lib/styles";

export const runtime = "nodejs";
export const maxDuration = 300;

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];

interface Body {
  imageBase64?: string;
  mediaType?: string;
  styleId?: string;
  tier?: string;
  region?: string;
  access?: string;
  areaM2?: number;
  notes?: string;
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const { imageBase64 } = body;
  const mediaType = body.mediaType as MediaType;
  const styleId = body.styleId as StyleId;
  const tier = (body.tier ?? "standard") as TierId;
  const region = (body.region ?? "metro") as RegionId;
  const access = (body.access ?? "moderate") as AccessId;

  if (!imageBase64) return NextResponse.json({ error: "A backyard photo is required." }, { status: 400 });
  if (!MEDIA_TYPES.includes(mediaType)) {
    return NextResponse.json({ error: "Photo must be a JPEG, PNG or WebP." }, { status: 400 });
  }
  const style = STYLE_BY_ID[styleId];
  if (!style) return NextResponse.json({ error: "Unknown style." }, { status: 400 });
  if (!TIERS[tier] || !REGIONS[region] || !ACCESS[access]) {
    return NextResponse.json({ error: "Unknown tier, region or access option." }, { status: 400 });
  }

  try {
    const { analysis, mocked } = await analyzePhoto({
      imageBase64,
      mediaType,
      styleId,
      tier: `${tier} — ${TIERS[tier].blurb}`,
      region: REGIONS[region].label,
      access: ACCESS[access].label,
      declaredAreaM2: body.areaM2,
      notes: body.notes,
    });

    const quote = buildQuote({
      lines: analysis.scope.map((l) => ({
        itemId: l.item_id,
        quantity: l.quantity,
        label: l.label,
        reason: l.reason,
      })),
      region,
      tier,
      access,
      styleIndex: style.costIndex,
    });

    return NextResponse.json({ analysis, quote, mockedAnalysis: mocked });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
