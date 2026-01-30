import { describe, expect, test } from "vitest";
import { getTestDb } from "./helpers/testDb";
import {
  createPresentation,
  getPresentation,
  listPresentations,
  updatePresentation,
  deletePresentation,
} from "../src/repo/presentations.repo";

describe("presentations.repo (integration)", () => {
  test("CRUD presentation works", async () => {
    const db = getTestDb();

    const created = await createPresentation(db, { title: "Hello", slides: [] });
    expect(created.id).toBeTruthy();
    expect(created.title).toBe("Hello");

    const fetched = await getPresentation(db, created.id);
    expect(fetched?.id).toBe(created.id);

    const updated = await updatePresentation(db, created.id, { title: "Hello 2" });
    expect(updated?.title).toBe("Hello 2");

    const list = await listPresentations(db);
    expect(list.length).toBeGreaterThan(0);

    const deleted = await deletePresentation(db, created.id);
    expect(deleted?.id).toBe(created.id);

    const after = await getPresentation(db, created.id);
    expect(after).toBeNull();
  });
});
