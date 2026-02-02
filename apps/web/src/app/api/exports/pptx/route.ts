import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { createExport } from "@slideforge/core";

const BodySchema = z.object({
  presentationId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  if (!db) {
    return NextResponse.json(
      { error: "Server misconfigured: DATABASE_URL missing" },
      { status: 500 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const job = await createExport(db, {
    presentationId: parsed.data.presentationId,
    format: "pptx", // si ton schéma supporte format; sinon supprime et laisse le default côté core
  });

  return NextResponse.json({ exportId: job.id }, { status: 201 });
}
