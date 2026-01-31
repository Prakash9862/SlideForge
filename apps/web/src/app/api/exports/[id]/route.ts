// apps/web/src/app/api/exports/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { getExport } from "@slideforge/core";

const ParamsSchema = z.object({ id: z.string().uuid() });

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!db) {
    return NextResponse.json(
      { error: "Server misconfigured: DATABASE_URL missing" },
      { status: 500 },
    );
  }

  const raw = await ctx.params;
  const parsed = ParamsSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const job = await getExport(db, parsed.data.id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(job);
}

