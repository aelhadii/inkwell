Task: add multi-select delete to Inkwell, an nsh (TSX → native iOS) notes app at /Users/apple/code/projects/notes-app.

Read first: AGENTS.md (nsh rules — critical: components run once, read signals in JSX, header/scroll rules at the end), DESIGN.md, src/store.ts, src/screens/NotesList.tsx, src/screens/confirmDelete.ts, src/ui/NoteCard.tsx, src/haptics.ts. Grep .nsh/types/nsh/*.d.ts for every API before use (NavPage `headerLeft`, `ios.headerLeftItems` / `headerRightItems` (HeaderItem: systemItem | symbol | label), ContextMenu items, AlertDialog, LayoutAnimation).

You may edit ONLY: src/store.ts, src/store.test.ts, src/screens/NotesList.tsx, src/screens/confirmDelete.ts, src/ui/NoteCard.tsx, src/ui/index.ts, new src/ui/SelectionBar.tsx, App.test.tsx, src/ui/ui.test.tsx. Do not touch src/types.ts, theme.json, nsh.json, docs.

Behaviour (Apple Notes style "select mode"):
1. store.ts: add `removeNotes(ids: readonly string[]): void` — removes all in ONE raw.set + one markDirty; no-op if none match. Unit-test it in src/store.test.ts.
2. Entering select mode, two ways:
   a. List header: a "Select" text button on the leading side — native `ios.headerLeftItems: [{ key: "select", label: "Select", onPress }]` plus a `headerLeft` view fallback (testID "select-mode", text-ember 17px semibold) for tests/other platforms. Hidden when there are no notes.
   b. NoteCard long-press menu: add an item `{ id: "select", label: "Select", icon: "checkmark.circle" }` placed just above Delete; it enters select mode with that note already selected. NoteCard gets an optional `onSelectMode?: () => void` prop for it.
3. In select mode (a `selecting` signal + `selected` signal holding a Set<string> or string[] of ids, always written immutably):
   - Header: leading "Cancel" (exits, clears selection), title text "N Selected" (or "Select Notes" when 0) in the normal title font (replace the wordmark via headerTitle while selecting), trailing "Select All" / "Deselect All" (toggles over the currently VISIBLE notes) replacing the compose button. Provide native ios items and headerLeft/headerRight view fallbacks with testIDs "select-cancel", "select-all".
   - Search field and filter chips stay usable; selection survives filtering.
   - Tapping a card toggles its selection instead of opening the editor. Long-press menu is disabled while selecting (ContextMenu `disabled`).
   - NoteCard shows selection: new optional accessor props `selecting?: Accessor<boolean>` and `selected?: Accessor<boolean>`. While selecting, a 24px circle at the card's top-right: selected = bg-ember with a white check mark (a small SVG icon in assets/icons/check.svg is fine — you may add that file — tinted text-ember-ink), unselected = 2px border-hairline empty circle. Selected cards also get a 2px border-ember ring instead of the hairline. Accessibility: accessibilityState selected, and the label ends with ", selected" when selected.
   - The floating + button is replaced by src/ui/SelectionBar.tsx: a bar pinned to the bottom above the safe area (bg-card, border-t border-hairline, px-4 py-3) with a full-width destructive button "Delete (N)" (bg-danger text-white rounded-lg h-11 font-semibold, testID "delete-selected"), disabled and muted (opacity-40) when N = 0.
   - Delete: confirm via a new `confirmDeleteMany(count: number)` in confirmDelete.ts — title "Delete 1 note?" / "Delete 3 notes?", description "This can’t be undone.", Cancel / Delete (destructive). On confirm: removeNotes(ids), noteDeleted haptic, exit select mode.
   - Exiting select mode also happens automatically if no notes remain.
4. Tests in App.test.tsx (seed storage like the existing tests): enter via "select-mode", select two cards, title shows "2 Selected", delete-selected → confirm (see how existing tests answer the AlertDialog) → both gone and storage updated; Select All selects all visible; Cancel exits and tapping a card opens the editor again; entering from the context menu if the test API supports choosing a context-menu item (check test.d.ts `chooseMenuItem`/`longPress`), else skip and say so.

Done when `nsh check`, `nsh test` (all existing tests too), `nsh build .` are clean with no warnings. Paste final lines. Commit nothing. Report files changed, API added, decisions, anything not done.
