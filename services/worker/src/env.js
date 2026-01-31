import { z } from "zod";
const EnvSchema = z.object({
    DATABASE_URL: z.string().min(1),
    EXPORTS_DIR: z.string().default("/tmp/slideforge-exports"),
    POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1500),
});
export const env = EnvSchema.parse(process.env);
