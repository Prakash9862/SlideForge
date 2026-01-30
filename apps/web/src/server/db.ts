import { env } from "@/lib/env";
import { createDb } from "@slideforge/core";

export const db = env.DATABASE_URL ? createDb(env.DATABASE_URL) : null;
