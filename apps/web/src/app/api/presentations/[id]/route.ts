import { NextResponse } from "next/server";
import { PresentationSchema } from "@slideforge/contracts";
import { deletePresentation, getPresentation, updatePresentation } from "@slideforge/core";
import { db } from "@/server/db";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not set" }, { status: 500 });
  const { id } = await ctx.params;
  const row = await getPresentation(db, id);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ item: row });
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not set" }, { status: 500 });
  const { id } = await ctx.params;

  const body = await req.json();
  const parsed = PresentationSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await updatePresentation(db, id, {
    title: parsed.data.title,
    slides: parsed.data.slides,
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ item: updated });
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!db) return NextResponse.json({ error: "DATABASE_URL not set" }, { status: 500 });
  const { id } = await ctx.params;

  const deleted = await deletePresentation(db, id);
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
