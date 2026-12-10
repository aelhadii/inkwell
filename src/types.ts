// Shared contract between the data layer (src/model.ts, src/store.ts) and the UI (src/ui, src/screens).
// Change only with the coordinator's agreement.

export type NoteColor = "sand" | "sage" | "sky" | "rose" | "lilac";

export const NOTE_COLORS: readonly NoteColor[] = ["sand", "sage", "sky", "rose", "lilac"];

export interface Note {
  id: string;
  title: string;
  body: string;
  /** null = default card colour. */
  color: NoteColor | null;
  pinned: boolean;
  /** Epoch milliseconds. */
  createdAt: number;
  updatedAt: number;
}

/** List filter: everything, pinned only, or one colour. */
export type NoteFilter = { kind: "all" } | { kind: "pinned" } | { kind: "color"; color: NoteColor };

export type NotePatch = Partial<Pick<Note, "title" | "body" | "color" | "pinned">>;

/** Storage key; bump the suffix when the persisted shape changes. */
export const STORAGE_KEY = "inkwell.notes.v1";
