import { expect, open, test } from "nsh/test";
import { serializeNotes } from "./src/model";
import { STORAGE_KEY } from "./src/types";

test("real clock: Edited label and card refresh after an edit", async () => {
  const t = Date.now() - 11 * 60_000;
  const seed = [{ id: "a", title: "Groceries", body: "Milk", color: null, pinned: false, createdAt: t, updatedAt: t }];
  const app = await open("./App.tsx", { storage: { [STORAGE_KEY]: serializeNotes(seed) } });

  await app.waitFor("text:11m ago");
  await app.press("text:Groceries");
  await app.waitFor("text:Edited 11m ago");
  await app.type("id:note-body", " and eggs");
  await app.waitFor("text:Edited Just now", { timeout: 3000 });
  await app.back();
  await app.waitFor("text:Just now", { timeout: 3000 });
  expect(app.texts()).toContain("Milk and eggs");
});
