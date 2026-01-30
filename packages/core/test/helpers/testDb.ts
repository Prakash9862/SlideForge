import { createDb } from "../../src/db/client";

export function getTestDb() {
  const url = process.env.DATABASE_URL ?? process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error("Missing DATABASE_URL (or TEST_DATABASE_URL) for tests.");
  }
  return createDb(url);
}
