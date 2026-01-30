import { NextResponse } from "next/server";
import { PresentationSchema } from "@slideforge/contracts";
import { createPresentation, listPresentations } from "@slideforge/core";
import { db } from "@/server/db";

export async function GET() {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not set" }, { status: 500 });
  const rows = await listPresentations(db);
  return NextResponse.json({ items: rows });
}

export async function POST(req: Request) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not set" }, { status: 500 });

  const body = await req.json();

  // allow client to send Presentation-like payload (id optional)
  const parsed = PresentationSchema.omit({ id: true, createdAt: true, updatedAt: true }).safeParse(
    body,
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await createPresentation(db, {
    title: parsed.data.title,
    slides: parsed.data.slides,
  });

  return NextResponse.json({ item: created }, { status: 201 });
}
