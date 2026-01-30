import { NextResponse } from "next/server";

import { ExportCreateRequest, ExportCreateResponse } from "@slideforge/contracts";
import { db } from "@/server/db";

import { presentations } from "@slideforge/core/src/db/schema";
import { exportsTable } from "@slideforge/core/src/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = ExportCreateRequest.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { presentationId, format } = parsed.data;

  // ensure presentation exists
  const pres = await db.select().from(presentations).where(eq(presentations.id, presentationId));
  if (!pres[0]) {
    return NextResponse.json({ error: "Presentation not found" }, { status: 404 });
  }

  const rows = await db
    .insert(exportsTable)
    .values({ presentationId, format, status: "queued" })
    .returning();

  const created = rows[0];
  const res = ExportCreateResponse.parse({ exportId: created.id, status: created.status });

  return NextResponse.json(res);
}
