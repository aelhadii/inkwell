Task: build the data layer of Inkwell, an nsh (TSX → native iOS) notes app, in the repo at /Users/apple/code/projects/notes-app.

Read first: AGENTS.md (nsh rules, commands), PLAN.md (architecture and the exact store.ts API contract), src/types.ts (the Note contract — do not change it), and grep .nsh/types/nsh/index.d.ts for `Storage`, `signal`, `computed`, `batch`.

You may create/edit ONLY: src/model.ts, src/store.ts, src/model.test.ts, src/store.test.ts. Another worker is editing src/ui/** at the same time — do not touch it, App.tsx, or any other file.

1. src/model.ts — pure, framework-free functions (no nsh imports except types):
   - createNote(now: number, init?): Note — id from `${now.toString(36)}-${random}`; title/body default "", color null, pinned false.
   - applyPatch(note, patch, now): Note — returns a new object; bumps updatedAt only if a field actually changed.
   - sortNotes(notes): pinned first, then updatedAt desc (stable, new array).
   - normalize(text): lower-case, accents stripped (NFD + remove ̀-ͯ).
   - searchNotes(notes, query): matches every whitespace-separated term in title or body via normalize; empty query returns all.
   - filterNotes(notes, filter: NoteFilter).
   - visibleNotes(notes, filter, query) = sort(filter(search(...))).
   - noteTitle(note): title.trim() || first non-empty body line (max 60 chars) || "New note".
   - notePreview(note, maxChars=140): body without the line used as the title, whitespace collapsed.
   - isEmptyNote(note): title and body both blank.
   - relativeTime(ts, now): "Just now" (<60s), "5m ago", "3h ago", "Yesterday", weekday name within 7 days ("Monday"), else "Mar 4" (same year) or "Mar 4, 2025".
   - parseNotes(raw: string | null): Note[] — tolerant: invalid JSON or non-array → []; drops entries missing id; fills defaults for missing fields; unknown colors → null.
   - serializeNotes(notes): string.
2. src/store.ts — exactly the API in PLAN.md "store.ts API". Use signal/computed from "nsh" and Storage from "nsh" (async getItem/setItem; check signatures in index.d.ts). Keep the raw array in a signal; `notes` is a computed sorted view. load() reads STORAGE_KEY; if the key is absent (first launch) seed one welcome note: title "Welcome to Inkwell", body with 4–5 short lines explaining: tap + to write, long-press a note to pin/colour/delete, search finds words in any note, notes save automatically. Persist after every mutation, debounced 300 ms (setTimeout/clearTimeout); flush() writes immediately. Never throw from load: corrupt data → [] (and do not seed over it — keep the user's raw string untouched by not writing until a mutation happens).
3. Tests with `import { describe, test, expect } from "nsh/test"`: src/model.test.ts covering every model function incl. edge cases (accent-insensitive search, multi-term, pinned sort, relativeTime boundaries with a fixed `now`, parseNotes on garbage). If store tests are practical headless, add src/store.test.ts; otherwise skip and say why.

Done when: `nsh check`, `nsh test`, `nsh build .` are all clean (paste their final lines in your report). Commit nothing — the coordinator commits. Report: files written, exported API, test count, anything in PLAN.md you could not follow.
