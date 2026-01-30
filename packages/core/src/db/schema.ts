import { pgTable, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const presentations = pgTable("presentations", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  // slides stored as JSON for MVP (later: normalize if needed)
  slides: jsonb("slides").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const exportsTable = pgTable("exports", {
  id: uuid("id").defaultRandom().primaryKey(),
  presentationId: uuid("presentation_id").notNull(),
  format: text("format").notNull(), // "pptx" | "pdf"
  status: text("status").notNull().default("queued"), // queued|running|done|failed
  resultUrl: text("result_url"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
