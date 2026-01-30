import { NextResponse } from "next/server";
import { GenerateRequestSchema, GenerateResponseSchema } from "@slideforge/contracts";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = GenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { prompt } = parsed.data;

  const response = GenerateResponseSchema.parse({
    presentation: {
      title: `Deck: ${prompt.slice(0, 40)}${prompt.length > 40 ? "…" : ""}`,
      slides: [
        { id: "s1", type: "title", title: "SlideForge", subtitle: "Generated (stub)" },
        {
          id: "s2",
          type: "bullets",
          title: "Key points",
          bullets: ["Contract-first", "DB shared", "Export pipeline"],
        },
        { id: "s3", type: "quote", quote: "Ship the contract. Then ship the model." },
      ],
    },
  });

  return NextResponse.json(response);
}
