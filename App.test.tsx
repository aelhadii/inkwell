// End-to-end app flows: launch, create, search, the pinned section and filter,
// persistence, discarding empty notes and deleting from the editor.
import { expect, open, test } from "nsh/test";
import { serializeNotes } from "./src/model";
import { STORAGE_KEY } from "./src/types";
import type { Note } from "./src/types";

/** A fixed wall time for the manual clock, so relative dates are stable. */
const T0 = new Date("2026-01-15T12:00:00Z").getTime();
const clock = { time: T0 };

function note(id: string, title: string, body: string, extra: Partial<Note> = {}): Note {
  return {
    id,
    title,
    body,
    color: null,
    pinned: false,
    createdAt: T0 - 300_000,
    updatedAt: T0 - 300_000,
    ...extra,
  };
}

function storageWith(notes: Note[]): Record<string, string> {
  return { [STORAGE_KEY]: serializeNotes(notes) };
}

test("first launch seeds the welcome note", async () => {
  const app = await open("./App.tsx", { storage: {}, clock });

  await app.waitFor("text:Welcome to Inkwell");
  expect(app.texts()).toContain("Welcome to Inkwell");
  expect(app.texts()).toContain("Just now");
});

test("creates a note from +, types into it, and shows it in the list", async () => {
  const app = await open("./App.tsx", { storage: storageWith([]), clock });

  await app.waitFor("text:Nothing here yet");
  await app.press("id:new-note");
  await app.waitFor("id:note-title");
  await app.type("id:note-title", "Groceries");
  await app.type("id:note-body", "Milk and eggs");
  await app.back();

  await app.waitFor("text:Groceries");
  expect(app.texts()).toContain("Groceries");
  expect(app.texts()).toContain("Milk and eggs");
  await app.waitUntil(() => (app.storage()[STORAGE_KEY] ?? "").includes("Groceries"));
});

test("search filters notes by word and ignores accents", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([
      note("n1", "Café Crème", "Coffee with milk", { updatedAt: T0 - 120_000 }),
      note("n2", "Groceries", "Milk, eggs, bread", { updatedAt: T0 - 240_000 }),
      note("n3", "Weekend ideas", "Hike the coast", { updatedAt: T0 - 360_000 }),
    ]),
    clock,
  });

  await app.waitFor("text:Groceries");
  await app.type("id:search", "cafe");
  await app.waitFor("text:Café Crème");
  expect(app.texts()).toContain("Café Crème");
  expect(app.texts()).not.toContain("Groceries");
  expect(app.texts()).not.toContain("Weekend ideas");

  await app.clear("id:search");
  await app.type("id:search", "zzz");
  await app.waitFor("text:No matches");
  expect(app.texts()).toContain("Try another word or filter.");
});

test("the search clear button empties the query and brings every note back", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([
      note("n1", "Groceries", "Milk, eggs, bread"),
      note("n2", "Weekend ideas", "Hike the coast"),
    ]),
    clock,
  });

  await app.waitFor("text:Groceries");
  await app.type("id:search", "milk");
  expect(app.value("id:search")).toBe("milk");
  expect(app.shows("id:search-clear")).toBe(true);

  await app.press("id:search-clear");
  expect(app.value("id:search")).toBe("");
  expect(app.shows("id:search-clear")).toBe(false);

  // The field keeps the focus, so the next key lands in it without a tap.
  await app.keyboard.press("w");
  expect(app.value("id:search")).toBe("w");
  await app.press("id:search-clear");
  await app.waitFor("text:Weekend ideas");
  expect(app.texts()).toContain("Groceries");
});

test("the pinned filter shows only pinned notes", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([
      note("n1", "Pinned one", "Kept close", { pinned: true, updatedAt: T0 - 60_000 }),
      note("n2", "Loose one", "Just a note", { updatedAt: T0 - 120_000 }),
    ]),
    clock,
  });

  await app.waitFor("text:Pinned one");
  expect(app.texts()).toContain("Loose one");
  // Both sections are on screen, pinned first.
  expect(app.texts()).toContain("PINNED");
  expect(app.texts()).toContain("NOTES");

  await app.press("id:filter-pinned");
  await app.waitFor("text:Pinned one");
  expect(app.texts()).not.toContain("Loose one");

  // The pinned section's card opens its editor too.
  await app.press("text:Pinned one");
  await app.waitFor("id:note-title");
  expect(app.value("id:note-title")).toBe("Pinned one");
});

test("pinning from the editor moves the note into the pinned section", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([note("n1", "Groceries", "Milk")]),
    clock,
  });

  await app.waitFor("text:Groceries");
  // No pinned section yet, only the filter chip.
  expect(app.texts()).not.toContain("PINNED");

  await app.press("text:Groceries");
  await app.waitFor("id:pin-toggle");
  await app.press("id:pin-toggle");
  await app.waitFor("label:Unpin note");
  await app.back();

  await app.waitFor("text:Groceries");
  // The pinned section's label.
  expect(app.texts()).toContain("PINNED");
});

test("edits are saved and survive a fresh launch", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([note("n1", "Groceries", "Milk")]),
    clock,
  });

  await app.press("text:Groceries");
  await app.waitFor("id:note-body");
  expect(app.value("id:note-body")).toBe("Milk");
  await app.type("id:note-body", " and eggs");
  await app.back();
  await app.waitUntil(() => (app.storage()[STORAGE_KEY] ?? "").includes("Milk and eggs"));

  const reopened = await open("./App.tsx", { storage: app.storage(), clock });
  await reopened.press("text:Groceries");
  await reopened.waitFor("id:note-body");
  expect(reopened.value("id:note-body")).toBe("Milk and eggs");
});

test("a new note left empty is discarded on back", async () => {
  const app = await open("./App.tsx", { storage: storageWith([]), clock });

  await app.press("id:new-note");
  await app.waitFor("id:note-title");
  await app.back();

  await app.waitFor("text:Nothing here yet");
  await app.waitUntil(() => JSON.parse(app.storage()[STORAGE_KEY] ?? "[]").length === 0);
});

test("deleting from the editor asks first, then removes the note", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([note("n1", "Groceries", "Milk")]),
    clock,
  });

  await app.press("text:Groceries");
  await app.waitFor("id:delete-note");
  app.onDialog(() => "Delete");
  await app.press("id:delete-note");

  await app.waitFor("text:Nothing here yet");
  expect(app.dialogs()[0]?.title).toBe("Delete “Groceries”?");
  expect(app.texts()).not.toContain("Groceries");
});

test("Done saves the note and returns to the list", async () => {
  const app = await open("./App.tsx", { storage: storageWith([]), clock });

  await app.waitFor("id:compose");
  await app.press("id:compose");
  await app.waitFor("id:note-title");
  await app.type("id:note-title", "Ideas");
  await app.type("id:note-body", "Ship Inkwell to TestFlight");
  await app.press("id:done");

  await app.waitFor("text:Ideas");
  expect(app.shows("id:note-title")).toBe(false);
  await app.waitUntil(() => (app.storage()[STORAGE_KEY] ?? "").includes("Ship Inkwell"));
});

test("the list header shows the Inkwell wordmark", async () => {
  const app = await open("./App.tsx", { storage: storageWith([]), clock });
  await app.waitFor("label:Inkwell");
});

test("opening and leaving a blank new note leaves the list as it was", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([note("a", "Groceries", "Milk"), note("b", "Ideas", "Ship it")]),
    clock,
  });

  await app.waitFor("text:Groceries");
  await app.press("id:new-note");
  await app.waitFor("id:note-title");
  await app.back();

  await app.waitFor("text:Groceries");
  expect(app.count("text:New note")).toBe(0);
  expect(app.texts()).toContain("Ideas");
});

test("the editor's 'Edited' label updates after an edit", async () => {
  const app = await open("./App.tsx", { storage: storageWith([note("a", "Groceries", "Milk")]), clock });

  await app.waitFor("text:Groceries");
  await app.press("text:Groceries");
  await app.waitFor("id:note-body");
  await app.waitFor("text:Edited 5m ago");

  await app.type("id:note-body", " and eggs");
  await app.waitFor("text:Edited Just now");
});

test("select mode deletes several notes at once", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([
      note("n1", "Groceries", "Milk, eggs", { updatedAt: T0 - 60_000 }),
      note("n2", "Weekend ideas", "Hike the coast", { updatedAt: T0 - 120_000 }),
      note("n3", "Kept", "Still here", { updatedAt: T0 - 180_000 }),
    ]),
    clock,
  });

  await app.waitFor("text:Groceries");
  await app.press("id:select-mode");
  await app.waitFor("text:Select Notes");
  expect(app.shows("id:select-cancel")).toBe(true);
  expect(app.texts()).toContain("Select All");
  // Nothing chosen yet: Delete is muted and refuses presses.
  expect(app.enabled("id:delete-selected")).toBe(false);

  await app.press("text:Groceries");
  await app.press("text:Weekend ideas");
  await app.waitFor("text:2 Selected");
  expect(app.texts()).toContain("Delete (2)");
  expect(app.accessibility("label:Groceries, Milk, eggs, 1m ago, selected")?.selected).toBe(true);
  expect(app.accessibility("label:Kept, Still here, 3m ago")?.selected).toBe(false);

  app.onDialog(() => "Delete");
  await app.press("id:delete-selected");

  await app.waitFor("text:Kept");
  expect(app.dialogs()[0]?.title).toBe("Delete 2 notes?");
  expect(app.texts()).not.toContain("Groceries");
  expect(app.texts()).not.toContain("Weekend ideas");
  // Select mode exited with the notes and the + button is back.
  expect(app.shows("id:select-cancel")).toBe(false);
  expect(app.shows("id:new-note")).toBe(true);
  await app.waitUntil(() => JSON.parse(app.storage()[STORAGE_KEY] ?? "[]").length === 1);
});

test("Select All chooses the visible notes only", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([
      note("n1", "Pinned one", "Kept close", { pinned: true, updatedAt: T0 - 60_000 }),
      note("n2", "Loose one", "Just a note", { updatedAt: T0 - 120_000 }),
    ]),
    clock,
  });

  await app.waitFor("text:Pinned one");
  await app.press("id:filter-pinned");
  await app.waitFor("text:Pinned one");

  await app.press("id:select-mode");
  await app.press("id:select-all");
  await app.waitFor("text:1 Selected");
  expect(app.texts()).toContain("Deselect All");

  // Pressing it again clears the same visible notes.
  await app.press("id:select-all");
  await app.waitFor("text:Select Notes");
  expect(app.texts()).toContain("Select All");
});

test("Cancel leaves select mode and cards open again", async () => {
  const app = await open("./App.tsx", {
    storage: storageWith([note("n1", "Groceries", "Milk")]),
    clock,
  });

  await app.waitFor("text:Groceries");
  await app.press("id:select-mode");
  await app.press("text:Groceries");
  await app.waitFor("text:1 Selected");

  await app.press("id:select-cancel");
  await app.waitFor("id:select-mode");
  expect(app.shows("id:select-cancel")).toBe(false);

  await app.press("text:Groceries");
  await app.waitFor("id:note-title");
  expect(app.value("id:note-title")).toBe("Groceries");
});

test("with no notes there is no Select button", async () => {
  const app = await open("./App.tsx", { storage: storageWith([]), clock });

  await app.waitFor("text:Nothing here yet");
  expect(app.shows("id:select-mode")).toBe(false);
});

test("the list card shows the new text and date after an edit", async () => {
  const app = await open("./App.tsx", { storage: storageWith([note("a", "Groceries", "Milk")]), clock });

  await app.waitFor("text:5m ago");
  await app.press("text:Groceries");
  await app.waitFor("id:note-body");
  await app.type("id:note-body", " and eggs");
  await app.back();

  await app.waitFor("text:Milk and eggs");
  await app.waitFor("text:Just now");
});
