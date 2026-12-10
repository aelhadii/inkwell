# Inkwell — build plan

An offline-first notes app for iOS (iPhone first, iPad works), built with nsh 0.9 (TSX → native UIKit), shipped through TestFlight with `nsh package` + `nsh publish ios`. Design system: **Inkwell** (`DESIGN.md`, tokens in `theme.json`; browsable at https://claude.ai/artifact/CsjAthccLJcnVqQSZHzD9Q).

## Features (v1)

1. Notes list: two-column card grid, **Pinned** section first, then the rest by last edit (newest first).
2. Search (title + body, case- and accent-insensitive) and filter chips: All · Pinned · 5 colour dots.
3. Create: floating ember **+** button → new empty note opens in the editor; empty notes are discarded on back.
4. Editor: title + multiline body, autosave (debounced ~400 ms and on leave), colour picker, pin toggle, delete, "Edited 2m ago".
5. Long-press a card: Pin/Unpin, Colour ▸, Delete (confirm).
6. Persistence in `Storage` (`inkwell.notes.v1`, JSON array), survives restarts; corrupt data → start empty, never crash.
7. Light/dark follow the system; Dynamic Type friendly; haptics on create/delete; accessibility labels on icon buttons.
8. First launch seeds one "Welcome to Inkwell" note.

## Architecture

```
App.tsx                 mount(): <NavStack> with routes { name: "list" } | { name: "editor"; id: string }
src/types.ts            Note, NoteColor, NoteFilter, NotePatch, STORAGE_KEY   (contract — fixed)
src/model.ts            pure logic: createNote, applyPatch, sortNotes, filterNotes, searchNotes,
                        visibleNotes, notePreview, noteTitle, relativeTime, isEmptyNote, parseNotes/serializeNotes
src/store.ts            reactive store: notes signal, load()/persist via Storage, add/update/remove/togglePin/setColor,
                        getNote(id), seeds welcome note on first launch
src/nav.ts              createNavStack<Route>
src/ui/                 Inkwell components: NoteCard, SearchField, FilterChips, NewNoteButton, EmptyState,
                        ColorDot, ColorPicker, SectionLabel
src/screens/NotesList.tsx
src/screens/Editor.tsx
*.test.ts(x)            nsh/test: model unit tests + App flows (create, search, pin, delete, persistence)
```

### store.ts API (contract for the UI)

```ts
export const notes: () => Note[];                       // reactive accessor, sorted pinned-first then updatedAt desc
export function ready(): boolean;                        // true after the first load from Storage
export function load(): Promise<void>;                   // idempotent; called once from App
export function getNote(id: string): Note | undefined;   // reactive read
export function addNote(init?: Partial<Pick<Note, "title" | "body" | "color">>): Note;
export function updateNote(id: string, patch: NotePatch): void;   // bumps updatedAt when content changes
export function removeNote(id: string): void;
export function togglePin(id: string): void;
export function setColor(id: string, color: NoteColor | null): void;
export function flush(): Promise<void>;                 // write pending changes now
```

## Orchestration

Built by Orca workers running **opencode with `deepseek/deepseek-flash`**, coordinated by Claude Code:

| Phase | Worker | Owns | Done when |
|---|---|---|---|
| 1 | data | `src/model.ts`, `src/store.ts`, `src/model.test.ts` | unit tests pass, `nsh check` clean |
| 1 | ui-kit | `src/ui/**` | components typecheck, no unknown classes |
| 2 | screens | `src/nav.ts`, `src/screens/**`, `App.tsx`, `App.test.tsx` | app flows tested end-to-end |
| 3 | coordinator | review, fixes, release docs | all green |

## Release to TestFlight (needs a Mac with Xcode — see RELEASE.md)

`nsh.json` `id` is `com.ame.inkwell`. Change it to the bundle ID you register before the first App Store upload, because it can't change afterwards.
