import { eq } from "drizzle-orm";

import type { DbClient } from "../db/client";
import { presentations } from "../db/schema";

type Conn = DbClient;

export async function listPresentations(conn: Conn) {
  return conn.select().from(presentations).orderBy(presentations.createdAt);
}

export async function getPresentation(conn: Conn, id: string) {
  const rows = await conn.select().from(presentations).where(eq(presentations.id, id));

  return rows[0] ?? null;
}

export async function createPresentation(conn: Conn, params: { title: string; slides: unknown }) {
  const rows = await conn
    .insert(presentations)
    .values({ title: params.title, slides: params.slides })
    .returning();

  // drizzle typings: returning() peut être typé "array", on protège
  return rows[0]!;
}

export async function updatePresentation(
  conn: Conn,
  id: string,
  params: { title?: string; slides?: unknown },
) {
  const rows = await conn
    .update(presentations)
    .set({ ...params, updatedAt: new Date() })
    .where(eq(presentations.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function deletePresentation(conn: Conn, id: string) {
  const rows = await conn.delete(presentations).where(eq(presentations.id, id)).returning();

  return rows[0] ?? null;
}
