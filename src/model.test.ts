// Unit tests for the pure note model: no app is opened, every function takes
// and returns plain values.

import { describe, expect, test } from "nsh/test";
import {
  applyPatch,
  createNote,
  filterNotes,
  isEmptyNote,
  notePreview,
  noteTitle,
  normalize,
  parseNotes,
  relativeTime,
  searchNotes,
  serializeNotes,
  sortNotes,
  visibleNotes,
} from "./model";
import type { Note } from "./types";

function note(over: Partial<Note> & { id: string }): Note {
  return {
    id: over.id,
    title: over.title ?? "",
    body: over.body ?? "",
    color: over.color ?? null,
    pinned: over.pinned ?? false,
    createdAt: over.createdAt ?? 0,
    updatedAt: over.updatedAt ?? 0,
  };
}

const NOW = new Date(2026, 2, 4, 12, 0, 0, 0).getTime(); // Wed 4 Mar 2026, local noon
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("createNote", () => {
  test("fills the defaults", () => {
    const created = createNote(NOW);
    expect(created.title).toBe("");
    expect(created.body).toBe("");
    expect(created.color).toBeNull();
    expect(created.pinned).toBe(false);
    expect(created.createdAt).toBe(NOW);
    expect(created.updatedAt).toBe(NOW);
  });

  test("builds the id from the time and a random suffix", () => {
    const created = createNote(NOW);
    expect(created.id.startsWith(`${NOW.toString(36)}-`)).toBe(true);
    expect(created.id.length).toBeGreaterThan(NOW.toString(36).length + 1);
  });

  test("keeps ids unique within one millisecond", () => {
    const ids = new Set<string>();
    for (let i = 0; i < 200; i += 1) ids.add(createNote(NOW).id);
    expect(ids.size).toBe(200);
  });

  test("takes the initial fields it is given", () => {
    const created = createNote(NOW, { title: "Groceries", body: "Milk", color: "sage" });
    expect(created.title).toBe("Groceries");
    expect(created.body).toBe("Milk");
    expect(created.color).toBe("sage");
    expect(created.pinned).toBe(false);
  });

  test("does not share the caller's object", () => {
    const init = { title: "A" };
    const created = createNote(NOW, init);
    init.title = "B";
    expect(created.title).toBe("A");
  });
});

describe("applyPatch", () => {
  test("returns a new object and bumps updatedAt on a real change", () => {
    const before = note({ id: "a", title: "Old", createdAt: 1, updatedAt: 1 });
    const after = applyPatch(before, { title: "New" }, NOW);
    expect(after).not.toBe(before);
    expect(after.title).toBe("New");
    expect(after.updatedAt).toBe(NOW);
    expect(after.createdAt).toBe(1);
    expect(after.id).toBe("a");
  });

  test("leaves updatedAt alone when nothing changed", () => {
    const before = note({ id: "a", title: "Same", body: "Body", updatedAt: 7 });
    const after = applyPatch(before, { title: "Same", body: "Body" }, NOW);
    expect(after.updatedAt).toBe(7);
    expect(after.title).toBe("Same");
  });

  test("ignores undefined patch fields", () => {
    const before = note({ id: "a", title: "Kept", color: "rose", updatedAt: 3 });
    const after = applyPatch(before, { title: undefined, color: undefined }, NOW);
    expect(after.title).toBe("Kept");
    expect(after.color).toBe("rose");
    expect(after.updatedAt).toBe(3);
  });

  test("bumps updatedAt for colour and pin changes", () => {
    const before = note({ id: "a", color: null, pinned: false, updatedAt: 3 });
    const coloured = applyPatch(before, { color: "sky" }, NOW);
    expect(coloured.color).toBe("sky");
    expect(coloured.updatedAt).toBe(NOW);

    const pinned = applyPatch(before, { pinned: true }, NOW + 1);
    expect(pinned.pinned).toBe(true);
    expect(pinned.updatedAt).toBe(NOW + 1);
  });

  test("does not touch the note it was given", () => {
    const before = note({ id: "a", title: "Old", body: "Text", updatedAt: 1 });
    const snapshot = { ...before };
    applyPatch(before, { title: "New", body: "Other" }, NOW);
    expect(before).toEqual(snapshot);
  });
});

describe("sortNotes", () => {
  test("puts pinned notes first, then the most recently edited", () => {
    const old = note({ id: "old", updatedAt: 100 });
    const fresh = note({ id: "fresh", updatedAt: 300 });
    const pinnedOld = note({ id: "pinned-old", updatedAt: 50, pinned: true });
    const pinnedFresh = note({ id: "pinned-fresh", updatedAt: 200, pinned: true });

    const sorted = sortNotes([old, pinnedOld, fresh, pinnedFresh]);
    expect(sorted.map((n) => n.id)).toEqual(["pinned-fresh", "pinned-old", "fresh", "old"]);
  });

  test("is stable for equal times and returns a new array", () => {
    const first = note({ id: "first", updatedAt: 100 });
    const second = note({ id: "second", updatedAt: 100 });
    const input = [first, second];
    const sorted = sortNotes(input);
    expect(sorted).not.toBe(input);
    expect(sorted.map((n) => n.id)).toEqual(["first", "second"]);
    expect(input.map((n) => n.id)).toEqual(["first", "second"]);
  });

  test("handles an empty list", () => {
    expect(sortNotes([])).toEqual([]);
  });
});

describe("normalize", () => {
  test("lower-cases", () => {
    expect(normalize("HELLO World")).toBe("hello world");
  });

  test("strips accents", () => {
    expect(normalize("Café Crème")).toBe("cafe creme");
    expect(normalize("Ångström")).toBe("angstrom");
    expect(normalize("Ünïcode")).toBe("unicode");
  });

  test("leaves plain text alone", () => {
    expect(normalize("plain notes, 42")).toBe("plain notes, 42");
  });
});

describe("searchNotes", () => {
  const cafe = note({
    id: "cafe",
    title: "Café crème",
    body: "The best coffee in town.",
  });
  const shopping = note({
    id: "shopping",
    title: "Groceries",
    body: "Milk, eggs and bread.",
  });
  const all = [cafe, shopping];

  test("is case and accent insensitive", () => {
    expect(searchNotes(all, "CAFE").map((n) => n.id)).toEqual(["cafe"]);
    expect(searchNotes(all, "creme").map((n) => n.id)).toEqual(["cafe"]);
    expect(searchNotes(all, "café").map((n) => n.id)).toEqual(["cafe"]);
  });

  test("searches the body too", () => {
    expect(searchNotes(all, "bread").map((n) => n.id)).toEqual(["shopping"]);
  });

  test("needs every term, across title and body", () => {
    expect(searchNotes(all, "cafe town").map((n) => n.id)).toEqual(["cafe"]);
    expect(searchNotes(all, "milk eggs").map((n) => n.id)).toEqual(["shopping"]);
    expect(searchNotes(all, "milk coffee")).toEqual([]);
  });

  test("tolerates extra whitespace", () => {
    expect(searchNotes(all, "  milk    eggs  ").map((n) => n.id)).toEqual(["shopping"]);
  });

  test("returns every note for an empty query", () => {
    const result = searchNotes(all, "   ");
    expect(result.map((n) => n.id)).toEqual(["cafe", "shopping"]);
    expect(result).not.toBe(all);
  });

  test("returns no notes when nothing matches", () => {
    expect(searchNotes(all, "zzz")).toEqual([]);
  });
});

describe("filterNotes", () => {
  const plain = note({ id: "plain", color: null, updatedAt: 3 });
  const pinned = note({ id: "pinned", pinned: true, color: "rose", updatedAt: 2 });
  const blue = note({ id: "blue", color: "sky", updatedAt: 1 });
  const all = [plain, pinned, blue];

  test("all keeps every note", () => {
    const result = filterNotes(all, { kind: "all" });
    expect(result.map((n) => n.id)).toEqual(["plain", "pinned", "blue"]);
    expect(result).not.toBe(all);
  });

  test("pinned keeps the pinned notes only", () => {
    expect(filterNotes(all, { kind: "pinned" }).map((n) => n.id)).toEqual(["pinned"]);
  });

  test("color keeps one colour", () => {
    expect(filterNotes(all, { kind: "color", color: "sky" }).map((n) => n.id)).toEqual(["blue"]);
    expect(filterNotes(all, { kind: "color", color: "lilac" })).toEqual([]);
  });
});

describe("visibleNotes", () => {
  test("filters, searches, then sorts", () => {
    const notes = [
      note({ id: "old", title: "Old idea", updatedAt: 10 }),
      note({ id: "new", title: "New idea", updatedAt: 30 }),
      note({ id: "pinned", title: "Old idea", updatedAt: 5, pinned: true }),
      note({ id: "other", title: "Groceries", updatedAt: 40 }),
    ];

    const visible = visibleNotes(notes, { kind: "all" }, "idea");
    expect(visible.map((n) => n.id)).toEqual(["pinned", "new", "old"]);

    expect(visibleNotes(notes, { kind: "pinned" }, "").map((n) => n.id)).toEqual(["pinned"]);
    expect(visibleNotes(notes, { kind: "all" }, "nothing")).toEqual([]);
  });
});

describe("noteTitle", () => {
  test("uses the trimmed title", () => {
    expect(noteTitle(note({ id: "a", title: "  Shopping  " }))).toBe("Shopping");
  });

  test("falls back to the first non-empty body line", () => {
    const n = note({ id: "a", title: "   ", body: "\n\n  First line of the note\nSecond line" });
    expect(noteTitle(n)).toBe("First line of the note");
  });

  test("caps the body line at 60 characters", () => {
    const line = "x".repeat(100);
    const title = noteTitle(note({ id: "a", body: line }));
    expect(title).toHaveLength(60);
    expect(title).toBe(line.slice(0, 60));
  });

  test("says New note when everything is blank", () => {
    expect(noteTitle(note({ id: "a", title: " ", body: "\n\t\n" }))).toBe("New note");
  });
});

describe("notePreview", () => {
  test("drops the body line the title took", () => {
    const n = note({ id: "a", body: "First line\nSecond line\nThird line" });
    expect(notePreview(n)).toBe("Second line Third line");
  });

  test("keeps the whole body when the note has a title", () => {
    const n = note({ id: "a", title: "Kept", body: "First line\nSecond line" });
    expect(notePreview(n)).toBe("First line Second line");
  });

  test("collapses whitespace", () => {
    const n = note({ id: "a", title: "T", body: "  one \n\n two\t\tthree   four " });
    expect(notePreview(n)).toBe("one two three four");
  });

  test("caps the length", () => {
    const n = note({ id: "a", title: "T", body: "word ".repeat(100) });
    const preview = notePreview(n, 20);
    expect(preview).toBe("word word word word");
    expect(preview.length).toBeLessThanOrEqual(20);
  });

  test("is empty for an empty body", () => {
    expect(notePreview(note({ id: "a", body: "  \n " }))).toBe("");
  });
});

describe("isEmptyNote", () => {
  test("is true when title and body are blank", () => {
    expect(isEmptyNote(note({ id: "a", title: " ", body: "\n\t" }))).toBe(true);
  });

  test("is false when either has text", () => {
    expect(isEmptyNote(note({ id: "a", title: "Title" }))).toBe(false);
    expect(isEmptyNote(note({ id: "a", body: "Body" }))).toBe(false);
  });
});

describe("relativeTime", () => {
  test("just now under a minute", () => {
    expect(relativeTime(NOW, NOW)).toBe("Just now");
    expect(relativeTime(NOW - 59_000, NOW)).toBe("Just now");
    expect(relativeTime(NOW + 5 * MINUTE, NOW)).toBe("Just now");
  });

  test("minutes and hours", () => {
    expect(relativeTime(NOW - MINUTE, NOW)).toBe("1m ago");
    expect(relativeTime(NOW - 5 * MINUTE, NOW)).toBe("5m ago");
    expect(relativeTime(NOW - 59 * MINUTE, NOW)).toBe("59m ago");
    expect(relativeTime(NOW - HOUR, NOW)).toBe("1h ago");
    expect(relativeTime(NOW - 3 * HOUR, NOW)).toBe("3h ago");
    expect(relativeTime(NOW - 23 * HOUR, NOW)).toBe("23h ago");
  });

  test("yesterday", () => {
    expect(relativeTime(NOW - 25 * HOUR, NOW)).toBe("Yesterday");
    expect(relativeTime(NOW - 47 * HOUR, NOW)).toBe("Yesterday");
  });

  test("weekday names within a week", () => {
    // Wed 4 Mar 2026, so two days back is Monday and six is Thursday.
    expect(relativeTime(NOW - 2 * DAY, NOW)).toBe("Monday");
    expect(relativeTime(NOW - 3 * DAY, NOW)).toBe("Sunday");
    expect(relativeTime(NOW - 6 * DAY, NOW)).toBe("Thursday");
  });

  test("month and day after a week", () => {
    expect(relativeTime(NOW - 7 * DAY, NOW)).toBe("Feb 25");
    expect(relativeTime(new Date(2026, 0, 9, 8, 0).getTime(), NOW)).toBe("Jan 9");
  });

  test("adds the year when it differs", () => {
    expect(relativeTime(new Date(2025, 2, 4, 12, 0).getTime(), NOW)).toBe("Mar 4, 2025");
    expect(relativeTime(new Date(2024, 11, 31, 23, 0).getTime(), NOW)).toBe("Dec 31, 2024");
  });
});

describe("parseNotes", () => {
  test("reads nothing from nothing", () => {
    expect(parseNotes(null)).toEqual([]);
    expect(parseNotes("")).toEqual([]);
  });

  test("returns an empty list for garbage", () => {
    expect(parseNotes("not json at all")).toEqual([]);
    expect(parseNotes("{")).toEqual([]);
    expect(parseNotes("{}")).toEqual([]);
    expect(parseNotes('"notes"')).toEqual([]);
    expect(parseNotes("42")).toEqual([]);
  });

  test("reads a valid list", () => {
    const stored = [note({ id: "a", title: "One", body: "Body", color: "rose", pinned: true, createdAt: 5, updatedAt: 9 })];
    expect(parseNotes(JSON.stringify(stored))).toEqual(stored);
  });

  test("drops entries without an id", () => {
    const parsed = parseNotes('[{"title":"No id"},{"id":"kept","title":"Yes"}]');
    expect(parsed.map((n) => n.id)).toEqual(["kept"]);
    expect(parseNotes('[{"id":42},{"id":""},{"id":null}]')).toEqual([]);
  });

  test("drops entries that are not objects", () => {
    const parsed = parseNotes('[null,5,"id",["id"],{"id":"kept"}]');
    expect(parsed.map((n) => n.id)).toEqual(["kept"]);
  });

  test("fills in missing fields", () => {
    expect(parseNotes('[{"id":"a"}]')).toEqual([
      { id: "a", title: "", body: "", color: null, pinned: false, createdAt: 0, updatedAt: 0 },
    ]);
  });

  test("takes updatedAt from createdAt when absent", () => {
    const parsed = parseNotes('[{"id":"a","createdAt":123}]');
    expect(parsed[0].createdAt).toBe(123);
    expect(parsed[0].updatedAt).toBe(123);
  });

  test("maps unknown colours to null and ignores bad booleans", () => {
    const parsed = parseNotes('[{"id":"a","color":"purple","pinned":"yes"},{"id":"b","color":"lilac","pinned":true}]');
    expect(parsed[0].color).toBeNull();
    expect(parsed[0].pinned).toBe(false);
    expect(parsed[1].color).toBe("lilac");
    expect(parsed[1].pinned).toBe(true);
  });

  test("replaces non-string text with empty strings", () => {
    const parsed = parseNotes('[{"id":"a","title":7,"body":["x"]}]');
    expect(parsed[0].title).toBe("");
    expect(parsed[0].body).toBe("");
  });

  test("round-trips what serializeNotes wrote", () => {
    const notes = [
      note({ id: "a", title: "Café", body: "Milk", color: "sky", pinned: true, createdAt: 1, updatedAt: 2 }),
      note({ id: "b" }),
    ];
    expect(parseNotes(serializeNotes(notes))).toEqual(notes);
  });
});

describe("serializeNotes", () => {
  test("writes a JSON array", () => {
    const notes = [note({ id: "a", title: "T", body: "B", color: "sand", pinned: true, createdAt: 1, updatedAt: 2 })];
    const raw = serializeNotes(notes);
    expect(JSON.parse(raw)).toEqual(notes);
  });

  test("writes an empty array for no notes", () => {
    expect(serializeNotes([])).toBe("[]");
  });
});
