import { and, desc, eq } from "drizzle-orm";

import type { DbClient } from "../db/client.js";
import { exportsTable } from "../db/schema.js";

/**
 * Statuts réels du système.
 * IMPORTANT : l’UI doit utiliser "running", pas "processing".
 */
export type ExportStatus = "queued" | "running" | "done" | "failed";

/**
 * Format supporté actuellement.
 * (extensible plus tard sans casser l’existant)
 */
export type ExportFormat = "pptx";

/**
 * Crée un export en base.
 * Utilisé par l’API web (enqueue).
 */
export async function createExport(
  db: DbClient,
  params: {
    presentationId: string;
    format: ExportFormat;
  },
) {
  const rows = await db
    .insert(exportsTable)
    .values({
      presentationId: params.presentationId,
      format: params.format,
      status: "queued",
    })
    .returning();

  return rows[0] ?? null;
}

/**
 * Récupère un export par id.
 * Utilisé par:
 * - l’API download
 * - le debug
 */
export async function getExport(db: DbClient, id: string) {
  const rows = await db.select().from(exportsTable).where(eq(exportsTable.id, id));

  return rows[0] ?? null;
}

/**
 * Liste les exports d’une présentation.
 * Ordre : plus récents en premier (DESC).
 * C’est la base de l’UI minimale d’observabilité.
 */
export async function listExportsByPresentationId(
  db: DbClient,
  presentationId: string,
  limit = 50,
) {
  return db
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.presentationId, presentationId))
    .orderBy(desc(exportsTable.createdAt))
    .limit(limit);
}

/**
 * Claim du prochain export queued.
 * Version volontairement simple (1 worker).
 */
export async function claimNextQueuedExport(db: DbClient) {
  const queued = await db
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.status, "queued"))
    .orderBy(exportsTable.createdAt)
    .limit(1);

  const job = queued[0];
  if (!job) return null;

  const locked = await db
    .update(exportsTable)
    .set({
      status: "running",
      updatedAt: new Date(),
    })
    .where(and(eq(exportsTable.id, job.id), eq(exportsTable.status, "queued")))
    .returning();

  return locked[0] ?? null;
}

/**
 * Marque l’export comme terminé.
 * resultUrl = chemin final du fichier.
 */
export async function markDone(db: DbClient, id: string, resultUrl: string) {
  const rows = await db
    .update(exportsTable)
    .set({
      status: "done",
      resultUrl,
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(exportsTable.id, id))
    .returning();

  return rows[0] ?? null;
}

/**
 * Marque l’export comme échoué.
 * error = message lisible (pas de stack complète).
 */
export async function markFailed(db: DbClient, id: string, error: string) {
  const rows = await db
    .update(exportsTable)
    .set({
      status: "failed",
      error,
      updatedAt: new Date(),
    })
    .where(eq(exportsTable.id, id))
    .returning();

  return rows[0] ?? null;
}
