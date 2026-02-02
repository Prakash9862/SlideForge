import { eq } from "drizzle-orm";
import type { DbClient } from "../db/client.js";
import { presentations as presentationsTable } from "../db/schema.js";

type Conn = DbClient;

export async function listPresentations(conn: Conn) {
  return conn.select().from(presentationsTable).orderBy(presentationsTable.createdAt);
}

export async function getPresentation(conn: Conn, id: string) {
  const rows = await conn.select().from(presentationsTable).where(eq(presentationsTable.id, id));
  return rows[0] ?? null;
}

export async function createPresentation(conn: Conn, params: { title: string; slides: unknown }) {
  const rows = await conn
    .insert(presentationsTable)
    .values({ title: params.title, slides: params.slides })
    .returning();
  return rows[0] ?? null;
}

export async function updatePresentation(
  conn: Conn,
  id: string,
  params: { title?: string; slides?: unknown },
) {
  const rows = await conn
    .update(presentationsTable)
    .set({ ...params, updatedAt: new Date() })
    .where(eq(presentationsTable.id, id))
    .returning();
  return rows[0] ?? null;
}

export async function deletePresentation(conn: Conn, id: string) {
  const rows = await conn
    .delete(presentationsTable)
    .where(eq(presentationsTable.id, id))
    .returning();
  return rows[0] ?? null;
}
