// The app's single store: one signal holding the raw notes array, a computed
// sorted view for the list, and debounced persistence through `Storage`.

import { Storage, computed, signal } from "nsh";
import { applyPatch, createNote, parseNotes, serializeNotes, sortNotes } from "./model";
import { STORAGE_KEY } from "./types";
import type { Note, NoteColor, NotePatch } from "./types";

/** How long a change waits before it is written. */
const PERSIST_DELAY = 300;

const WELCOME_TITLE = "Welcome to Inkwell";
const WELCOME_BODY = [
  "Tap + to write a new note.",
  "Long-press a note to pin it, colour it, or delete it.",
  "Search finds words in any note, even without the accents.",
  "Everything saves automatically — no save button to find.",
].join("\n");

/** Unsorted source of truth. Every write replaces it with a new array. */
const raw = signal<Note[]>([]);
const isReady = signal(false);

/** The list reads this: pinned first, then most recently edited. */
export const notes: () => Note[] = computed(() => sortNotes(raw()));

let loadPromise: Promise<void> | null = null;
let dirty = false;
let timer: ReturnType<typeof setTimeout> | null = null;
/** Writes run one after another so an older value never lands last. */
let writes: Promise<void> = Promise.resolve();

/** True once the first read from Storage finished (the app can show notes). */
export function ready(): boolean {
  return isReady();
}

function writeNow(value: string): Promise<void> {
  writes = writes.then(async () => {
    try {
      await Storage.setItem(STORAGE_KEY, value);
    } catch {
      // Storage full or refused: keep the app usable with what it has in memory.
    }
  });
  return writes;
}

/** Writes the current notes at once, dropping any pending debounce. */
export function flush(): Promise<void> {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  if (!dirty) return writes;
  dirty = false;
  return writeNow(serializeNotes(raw()));
}

function markDirty(): void {
  dirty = true;
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, PERSIST_DELAY);
}

/** Loads from Storage once. Never rejects: bad data simply gives an empty list. */
export function load(): Promise<void> {
  if (loadPromise === null) loadPromise = doLoad();
  return loadPromise;
}

async function doLoad(): Promise<void> {
  let stored: string | null = null;
  let readable = true;
  try {
    stored = await Storage.getItem(STORAGE_KEY);
  } catch {
    readable = false;
  }

  if (!readable) {
    // The store could not read: show nothing rather than seed over unknown data.
    isReady.set(true);
    return;
  }

  if (stored === null) {
    // First launch: one welcome note, written straight away.
    const welcome = createNote(Date.now(), { title: WELCOME_TITLE, body: WELCOME_BODY });
    raw.set([welcome]);
    isReady.set(true);
    await writeNow(serializeNotes(raw()));
    return;
  }

  // Corrupt data gives [] and is left untouched until the user changes something.
  raw.set(parseNotes(stored));
  isReady.set(true);
}

/** The note with `id`, read reactively; undefined when it is gone. */
export function getNote(id: string): Note | undefined {
  return raw().find((note) => note.id === id);
}

/** A timestamp no note already has, so notes made in the same millisecond still order. */
function stamp(): number {
  let latest = 0;
  for (const note of raw()) {
    if (note.updatedAt > latest) latest = note.updatedAt;
  }
  return Math.max(Date.now(), latest + 1);
}

/** Adds a note now and returns it. */
export function addNote(init?: Partial<Pick<Note, "title" | "body" | "color">>): Note {
  const note = createNote(stamp(), init);
  raw.set([...raw(), note]);
  markDirty();
  return note;
}

/** Applies a patch; `updatedAt` moves only when a field really changed. */
export function updateNote(id: string, patch: NotePatch): void {
  const now = stamp();
  let found = false;
  const next = raw().map((note) => {
    if (note.id !== id) return note;
    found = true;
    return applyPatch(note, patch, now);
  });
  if (!found) return;
  raw.set(next);
  markDirty();
}

export function removeNote(id: string): void {
  const current = raw();
  const next = current.filter((note) => note.id !== id);
  if (next.length === current.length) return;
  raw.set(next);
  markDirty();
}

/** Removes every note in `ids` in a single write; a no-op when none match. */
export function removeNotes(ids: readonly string[]): void {
  if (ids.length === 0) return;
  const doomed = new Set(ids);
  const current = raw();
  const next = current.filter((note) => !doomed.has(note.id));
  if (next.length === current.length) return;
  raw.set(next);
  markDirty();
}

/** Pinning is not an edit, so it leaves `updatedAt` alone. */
export function togglePin(id: string): void {
  const current = raw();
  if (!current.some((note) => note.id === id)) return;
  raw.set(current.map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)));
  markDirty();
}

/** Setting a colour is not an edit either. */
export function setColor(id: string, color: NoteColor | null): void {
  const current = raw();
  if (!current.some((note) => note.id === id && note.color !== color)) return;
  raw.set(current.map((note) => (note.id === id ? { ...note, color } : note)));
  markDirty();
}
