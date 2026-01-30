import { eq } from "drizzle-orm";

import { db } from "../db/client";
import { presentations } from "../db/schema";

type Db = typeof db;

export async function listPresentations(conn: Db) {
  return conn.select().from(presentations).orderBy(presentations.createdAt);
}

export async function getPresentation(conn: Db, id: string) {
  const rows = await conn.select().from(presentations).where(eq(presentations.id, id));
  return rows[0] ?? null;
}

export async function createPresentation(conn: Db, params: { title: string; slides: unknown }) {
  const rows = await conn
    .insert(presentations)
    .values({ title: params.title, slides: params.slides })
    .returning();
  return rows[0];
}

export async function updatePresentation(
  conn: Db,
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

export async function deletePresentation(conn: Db, id: string) {
  const rows = await conn.delete(presentations).where(eq(presentations.id, id)).returning();
  return rows[0] ?? null;
}
