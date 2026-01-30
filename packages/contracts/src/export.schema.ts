import { z } from "zod";

export const ExportFormat = z.enum(["pptx"]); // on garde simple pour l’instant
export type ExportFormat = z.infer<typeof ExportFormat>;

export const ExportStatus = z.enum(["queued", "running", "done", "failed"]);
export type ExportStatus = z.infer<typeof ExportStatus>;

export const ExportCreateRequest = z.object({
  presentationId: z.string().uuid(),
  format: ExportFormat.default("pptx"),
});
export type ExportCreateRequest = z.infer<typeof ExportCreateRequest>;

export const ExportCreateResponse = z.object({
  exportId: z.string().uuid(),
  status: ExportStatus,
});
export type ExportCreateResponse = z.infer<typeof ExportCreateResponse>;

export const ExportJob = z.object({
  id: z.string().uuid(),
  presentationId: z.string().uuid(),
  format: ExportFormat,
  status: ExportStatus,
  resultUrl: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});
export type ExportJob = z.infer<typeof ExportJob>;
