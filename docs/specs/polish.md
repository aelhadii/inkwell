Task: code polish pass on Inkwell, an nsh (TSX → native iOS) notes app at /Users/apple/code/projects/notes-app. The app works and ships; make the code and UI details production-clean without changing behaviour or the design.

Read first: AGENTS.md (nsh rules + the two header/scroll rules at the end), DESIGN.md, PLAN.md. Grep .nsh/types/nsh/*.d.ts for every API before using it.

You may edit ONLY files under src/ and App.tsx, App.test.tsx, realclock.test.tsx, and add new files under assets/icons/. Do not touch nsh.json, theme.json, README.md, RELEASE.md, scripts/, assets/fonts/, .gitignore. Another agent edits those at the same time.

Do:
1. Icons: replace the unicode glyphs with crisp vector icons — the pin "⚑" in src/ui/NoteCard.tsx and the editor's fallback header views in src/screens/Editor.tsx ("⚑", "🗑"), and the search "⌕" in src/ui/SearchField.tsx. Check .nsh/types/nsh/assets.d.ts for how `*.svg` imports work and the Image props in types.d.ts for tinting (e.g. `tintColor` style or a class) — icons must take theme colours (text-ember for pin, text-ink-muted for search, text-danger for delete) and follow dark mode. Draw simple 24×24 stroke icons (pin, magnifier, trash) as SVG files in assets/icons/. Keep accessibilityLabels; mark decorative icons accessibilityElementsHidden.
2. Accessibility: every pressable has role and accessibilityLabel; colour dots say their colour and selected state (accessibilityState selected); NoteCard's label reads "title, preview, date, pinned" in one string; min 44×44 hit area on small buttons (hitSlop if needed).
3. Remove dead code/unused imports/exports; make naming and comments consistent; no `any`; no leftover console logs. src/ui/Gallery.tsx + GalleryApp.tsx stay (QA harness) but must be tidy.
4. Small UX polish that keeps the design: search field gets returnKeyType="search" and clears on the clear button with focus kept; FilterChips row scrolls without a visible scrollbar (scrollbar={false}); the editor body Input has `autoCapitalize="sentences"`; Keyboard is dismissed when a list card is pressed.
5. Tests: keep all existing tests passing; add tests for anything you change that is testable (labels, clear button).

Done when `nsh check`, `nsh test`, `nsh build .` are clean with no warnings (paste final lines). Commit nothing. Report every change by file, anything you decided not to change and why.
