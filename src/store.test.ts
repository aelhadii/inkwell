// Store tests: the mutation API against the reactive store, without opening an
// app. Storage is left to the screens/App tests; load() and flush() are only
// checked for not throwing when the test host has no app storage.

import { beforeEach, describe, expect, test } from "nsh/test";
import {
  addNote,
  flush,
  getNote,
  load,
  notes,
  ready,
  removeNote,
  removeNotes,
  setColor,
  togglePin,
  updateNote,
} from "./store";
import type { Note } from "./types";

function clearAll(): void {
  for (const note of notes()) removeNote(note.id);
}

beforeEach(() => {
  clearAll();
});

describe("addNote", () => {
  test("adds a note and returns it", () => {
    const created = addNote();
    expect(created.title).toBe("");
    expect(created.body).toBe("");
    expect(created.color).toBeNull();
    expect(created.pinned).toBe(false);
    expect(notes().map((n: Note) => n.id)).toEqual([created.id]);
    expect(getNote(created.id)).toEqual(created);
  });

  test("takes the initial text and colour", () => {
    const created = addNote({ title: "Groceries", body: "Milk", color: "sage" });
    expect(getNote(created.id)?.title).toBe("Groceries");
    expect(getNote(created.id)?.body).toBe("Milk");
    expect(getNote(created.id)?.color).toBe("sage");
  });

  test("keeps the newest note first", () => {
    const first = addNote({ title: "First" });
    const second = addNote({ title: "Second" });
    expect(notes().map((n: Note) => n.id)).toEqual([second.id, first.id]);
  });
});

describe("updateNote", () => {
  test("writes the fields a patch names", () => {
    const created = addNote({ title: "Old" });
    updateNote(created.id, { title: "New", body: "Body" });
    const updated = getNote(created.id);
    expect(updated?.title).toBe("New");
    expect(updated?.body).toBe("Body");
    expect(updated?.updatedAt).toBeGreaterThanOrEqual(created.updatedAt);
  });

  test("moves an edited note ahead of a newer one", () => {
    const older = addNote({ title: "Older" });
    addNote({ title: "Newer" });
    updateNote(older.id, { title: "Older, edited" });
    expect(notes()[0].id).toBe(older.id);
  });

  test("ignores an unknown id", () => {
    const created = addNote({ title: "Kept" });
    updateNote("missing", { title: "Nope" });
    expect(notes().map((n: Note) => n.id)).toEqual([created.id]);
    expect(getNote("missing")).toBeUndefined();
  });
});

describe("togglePin", () => {
  test("pins a note to the front without editing it", () => {
    const older = addNote({ title: "Older" });
    addNote({ title: "Newer" });
    togglePin(older.id);
    expect(getNote(older.id)?.pinned).toBe(true);
    expect(getNote(older.id)?.updatedAt).toBe(older.updatedAt);
    expect(notes()[0].id).toBe(older.id);

    togglePin(older.id);
    expect(getNote(older.id)?.pinned).toBe(false);
    expect(notes()[1].id).toBe(older.id);
  });

  test("ignores an unknown id", () => {
    const created = addNote();
    togglePin("missing");
    expect(notes().map((n: Note) => n.id)).toEqual([created.id]);
  });
});

describe("setColor", () => {
  test("sets and clears the colour", () => {
    const created = addNote();
    setColor(created.id, "rose");
    expect(getNote(created.id)?.color).toBe("rose");
    setColor(created.id, null);
    expect(getNote(created.id)?.color).toBeNull();
  });
});

describe("removeNote", () => {
  test("removes the note", () => {
    const first = addNote({ title: "First" });
    const second = addNote({ title: "Second" });
    removeNote(first.id);
    expect(notes().map((n: Note) => n.id)).toEqual([second.id]);
    expect(getNote(first.id)).toBeUndefined();
  });

  test("ignores an unknown id", () => {
    const created = addNote();
    removeNote("missing");
    expect(notes().map((n: Note) => n.id)).toEqual([created.id]);
  });
});

describe("removeNotes", () => {
  test("removes every listed note at once", () => {
    const first = addNote({ title: "First" });
    const second = addNote({ title: "Second" });
    const third = addNote({ title: "Third" });
    removeNotes([first.id, third.id]);
    expect(notes().map((n: Note) => n.id)).toEqual([second.id]);
    expect(getNote(first.id)).toBeUndefined();
    expect(getNote(third.id)).toBeUndefined();
  });

  test("ignores unknown ids alongside real ones", () => {
    const kept = addNote({ title: "Kept" });
    removeNotes(["missing", kept.id, "also-missing"]);
    expect(notes()).toEqual([]);
  });

  test("does nothing when none match", () => {
    const created = addNote({ title: "Kept" });
    removeNotes(["missing"]);
    removeNotes([]);
    expect(notes().map((n: Note) => n.id)).toEqual([created.id]);
  });
});

describe("persistence", () => {
  test("load never throws and marks the store ready", async () => {
    await load();
    expect(ready()).toBe(true);
  });

  test("flush never throws when storage is unavailable", async () => {
    addNote({ title: "Unsaved" });
    await expect(flush()).resolves.toBe(undefined);
  });
});
