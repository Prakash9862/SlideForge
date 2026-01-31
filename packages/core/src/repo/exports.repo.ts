import { and, eq } from "drizzle-orm";

import type { DbClient } from "../db/client.js";
import { exportsTable } from "../db/schema.js";

export type ExportStatus = "queued" | "running" | "done" | "failed";
export type ExportFormat = "pptx";

export async function createExport(
  conn: DbClient,
  params: { presentationId: string; format: ExportFormat },
) {
  const rows = await conn
    .insert(exportsTable)
    .values({
      presentationId: params.presentationId,
      format: params.format,
      status: "queued",
    })
    .returning();

  return rows[0];
}

export async function getExport(conn: DbClient, id: string) {
  const rows = await conn.select().from(exportsTable).where(eq(exportsTable.id, id));
  return rows[0] ?? null;
}

export async function listQueuedExports(conn: DbClient, limit = 5) {
  return conn
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.status, "queued"))
    .orderBy(exportsTable.createdAt)
    .limit(limit);
}

// petite “verrouille” : on ne passe en running QUE si encore queued
export async function markRunning(conn: DbClient, id: string) {
  const rows = await conn
    .update(exportsTable)
    .set({ status: "running", updatedAt: new Date() })
    .where(and(eq(exportsTable.id, id), eq(exportsTable.status, "queued")))
    .returning();

  return rows[0] ?? null;
}

export async function markDone(conn: DbClient, id: string, resultUrl: string) {
  const rows = await conn
    .update(exportsTable)
    .set({ status: "done", resultUrl, error: null, updatedAt: new Date() })
    .where(eq(exportsTable.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function markFailed(conn: DbClient, id: string, error: string) {
  const rows = await conn
    .update(exportsTable)
    .set({ status: "failed", error, updatedAt: new Date() })
    .where(eq(exportsTable.id, id))
    .returning();

  return rows[0] ?? null;
}

export async function listExportsByPresentationId(conn: DbClient, presentationId: string) {
  return conn
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.presentationId, presentationId))
    .orderBy(exportsTable.createdAt);
}

/**
 * Claim atomique “logique” (safe enough) :
 * - prend le plus ancien queued
 * - tente markRunning (condition status=queued)
 * - si course perdue, retourne null (le worker repoll)
 */
export async function claimNextQueuedExport(conn: DbClient) {
  // 1) on prend le plus ancien queued
  const queued = await conn
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.status, "queued"))
    .orderBy(exportsTable.createdAt)
    .limit(1);

  const job = queued[0];
  if (!job) return null;

  // 2) lock transactionnel (queued -> running)
  const locked = await conn
    .update(exportsTable)
    .set({ status: "running", updatedAt: new Date() })
    .where(
      and(
        eq(exportsTable.id, job.id),
        eq(exportsTable.status, "queued"),
      ),
    )
    .returning();

  return locked[0] ?? null;
}
