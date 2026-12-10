// Pure note logic: no nsh imports, no signals, no storage. Everything here takes
// and returns plain values, so it can be unit tested outside the app engine.

import { NOTE_COLORS } from "./types";
import type { Note, NoteColor, NoteFilter, NotePatch } from "./types";

/** Longest title `noteTitle` makes out of a body line. */
const MAX_TITLE_CHARS = 60;

const SECONDS = 1_000;
const MINUTES = 60 * SECONDS;
const HOURS = 60 * MINUTES;
const DAYS = 24 * HOURS;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** Makes the `-${random}` half of an id unique even within one millisecond. */
let idSequence = 0;

function idPart(now: number): string {
  const noise = Math.random().toString(36).slice(2, 8);
  idSequence = (idSequence + 1) % 46_656; // 36^3
  return `${noise}${idSequence.toString(36).padStart(3, "0")}`;
}

function isNoteColor(value: unknown): value is NoteColor {
  return typeof value === "string" && (NOTE_COLORS as readonly string[]).includes(value);
}

function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

/** A new note with the given fields, created at `now` (epoch ms). */
export function createNote(
  now: number,
  init?: Partial<Pick<Note, "title" | "body" | "color" | "pinned">>,
): Note {
  return {
    id: `${now.toString(36)}-${idPart(now)}`,
    title: init?.title ?? "",
    body: init?.body ?? "",
    color: init?.color ?? null,
    pinned: init?.pinned ?? false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * `note` with `patch` applied as a new object. `updatedAt` moves to `now` only
 * when a field really changed; undefined patch fields are ignored.
 */
export function applyPatch(note: Note, patch: NotePatch, now: number): Note {
  const next: Note = { ...note };
  let changed = false;

  if (patch.title !== undefined && patch.title !== note.title) {
    next.title = patch.title;
    changed = true;
  }
  if (patch.body !== undefined && patch.body !== note.body) {
    next.body = patch.body;
    changed = true;
  }
  if (patch.color !== undefined && patch.color !== note.color) {
    next.color = patch.color;
    changed = true;
  }
  if (patch.pinned !== undefined && patch.pinned !== note.pinned) {
    next.pinned = patch.pinned;
    changed = true;
  }

  return changed ? { ...next, updatedAt: now } : next;
}

/** Pinned notes first, then most recently edited; stable; a new array. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

/** Lower-cased, accent-free text for searching: "Café Crème" → "cafe creme". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Notes with a term in the title or body; every whitespace-separated term must match. */
export function searchNotes(notes: Note[], query: string): Note[] {
  const terms = normalize(query)
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (terms.length === 0) return [...notes];

  return notes.filter((note) => {
    const haystack = `${normalize(note.title)}\n${normalize(note.body)}`;
    return terms.every((term) => haystack.includes(term));
  });
}

/** Notes the filter admits: everything, the pinned ones, or one colour. */
export function filterNotes(notes: Note[], filter: NoteFilter): Note[] {
  switch (filter.kind) {
    case "pinned":
      return notes.filter((note) => note.pinned);
    case "color":
      return notes.filter((note) => note.color === filter.color);
    case "all":
    default:
      return [...notes];
  }
}

/** What the notes screen shows: filtered, searched, then sorted. */
export function visibleNotes(notes: Note[], filter: NoteFilter, query: string): Note[] {
  return sortNotes(filterNotes(searchNotes(notes, query), filter));
}

/** The card title: the title, else the first body line (up to 60 chars), else "New note". */
export function noteTitle(note: Note): string {
  const title = note.title.trim();
  if (title.length > 0) return title;

  const line = note.body
    .split("\n")
    .map((part) => part.trim())
    .find((part) => part.length > 0);
  if (line === undefined) return "New note";

  return line.length > MAX_TITLE_CHARS ? line.slice(0, MAX_TITLE_CHARS).trimEnd() : line;
}

/** Card preview: the body, less the line the title took, whitespace collapsed. */
export function notePreview(note: Note, maxChars = 140): string {
  const lines = note.body.split("\n");
  let bodyLines = lines;

  if (isBlank(note.title)) {
    const titleLine = lines.findIndex((line) => line.trim().length > 0);
    if (titleLine >= 0) {
      bodyLines = [...lines.slice(0, titleLine), ...lines.slice(titleLine + 1)];
    }
  }

  const preview = bodyLines.join(" ").replace(/\s+/g, " ").trim();
  return preview.length > maxChars ? preview.slice(0, maxChars).trimEnd() : preview;
}

/** An empty note is discarded on leaving the editor. */
export function isEmptyNote(note: Note): boolean {
  return isBlank(note.title) && isBlank(note.body);
}

/** "Just now", "5m ago", "3h ago", "Yesterday", "Monday", "Mar 4", "Mar 4, 2025". */
export function relativeTime(ts: number, now: number): string {
  const diff = now - ts;

  if (diff < MINUTES) return "Just now";
  if (diff < HOURS) return `${Math.floor(diff / MINUTES)}m ago`;
  if (diff < DAYS) return `${Math.floor(diff / HOURS)}h ago`;

  const days = Math.floor(diff / DAYS);
  if (days === 1) return "Yesterday";

  const date = new Date(ts);
  if (days < 7) return WEEKDAYS[date.getDay()];

  const monthDay = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === new Date(now).getFullYear()
    ? monthDay
    : `${monthDay}, ${date.getFullYear()}`;
}

/**
 * Notes from the persisted JSON. Tolerant: anything unreadable gives `[]`, and
 * each entry keeps the fields it can while filling the rest with defaults.
 */
export function parseNotes(raw: string | null): Note[] {
  if (raw === null || raw.length === 0) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const notes: Note[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.id !== "string" || record.id.length === 0) continue;

    const createdAt = typeof record.createdAt === "number" ? record.createdAt : 0;
    const updatedAt = typeof record.updatedAt === "number" ? record.updatedAt : createdAt;

    notes.push({
      id: record.id,
      title: typeof record.title === "string" ? record.title : "",
      body: typeof record.body === "string" ? record.body : "",
      color: isNoteColor(record.color) ? record.color : null,
      pinned: record.pinned === true,
      createdAt,
      updatedAt,
    });
  }
  return notes;
}

/** The JSON stored under `STORAGE_KEY`. */
export function serializeNotes(notes: Note[]): string {
  return JSON.stringify(notes);
}
