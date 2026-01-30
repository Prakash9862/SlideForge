import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { exportsTable } from "@slideforge/core/src/db/schema";
import { eq } from "drizzle-orm";

const Params = z.object({ id: z.string().uuid() });

export async function GET(_: Request, ctx: { params: { id: string } }) {
  const parsed = Params.safeParse(ctx.params);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const rows = await db.select().from(exportsTable).where(eq(exportsTable.id, parsed.data.id));
  const job = rows[0] ?? null;

  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(job);
}
