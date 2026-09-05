import { NextResponse } from "next/server";
import { renderMakeover } from "@/lib/render";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  let body: { imageBase64?: string; mediaType?: string; prompt?: string; variations?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  if (!body.imageBase64 || !body.mediaType || !body.prompt) {
    return NextResponse.json({ error: "imageBase64, mediaType and prompt are all required." }, { status: 400 });
  }

  try {
    const result = await renderMakeover({
      imageBase64: body.imageBase64,
      mediaType: body.mediaType,
      prompt: body.prompt,
      variations: body.variations,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Render failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
