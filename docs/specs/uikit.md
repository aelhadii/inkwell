Task: build the Inkwell UI component kit for an nsh (TSX → native iOS) notes app in the repo at /Users/apple/code/projects/notes-app.

Read first: AGENTS.md (nsh rules — critical: components run once, read signals in JSX, no destructured props, all text in <Text>, tokens-only styling), DESIGN.md (the Inkwell design system: tokens, type ramp, component specs), src/types.ts (Note contract — do not change). Grep .nsh/types/nsh/index.d.ts, base.d.ts, mobile.d.ts for every element/prop before using it.

You may create/edit ONLY files under src/ui/. Another worker is writing src/model.ts and src/store.ts at the same time — do not import from them; take data via props. Do not touch any other file.

Build these components (one file each, named exports, typed props interfaces, plus src/ui/index.ts re-exporting all):
- colors.ts — `tintClass(color: NoteColor | null): string` mapping to "bg-card" | "bg-tint-sand" | …; `dotClass` similarly for swatches.
- NoteCard.tsx — props: title(), preview(), dateLabel(), color, pinned, onPress, onPin, onDelete, onColor(color), testID. Spec from DESIGN.md: tint fill, rounded-(--radius), 1px border-hairline, p-4, gap-2; title headline 17/semibold 1 line (numberOfLines — check Text props), preview 15px text-ink-muted max 3 lines, footer row: date 13px text-ink-muted + pin glyph in text-ember when pinned. Pressed state via active: class. Long-press context menu via `ContextMenu` from "nsh/base" with `items` (Pin/Unpin, Colour submenu with the 5 colours + Default, Delete destructive) and `onSelect({ id })`; check MenuButtonItem shape in base.d.ts (SF Symbols: "pin", "pin.slash", "paintpalette", "trash"). Accept props as accessors or values — choose one consistently and document it in a comment (accessor functions are preferred so List recycling stays reactive).
- SearchField.tsx — bg-sunken, rounded-lg (8), h-10, magnifier glyph (use an SF Symbol via Image if base.d.ts/index.d.ts supports `systemName`/symbol; otherwise a Text "⌕"), Input with placeholder "Search notes", value/onChange, clear button when non-empty (accessibilityLabel "Clear search"), testID "search".
- FilterChips.tsx — horizontal Scroll row: "All", "Pinned", then 5 ColorDots; selected chip bg-ember-soft text-ink, others bg-sunken; props: value: NoteFilter, onChange. testIDs "filter-all", "filter-pinned", "filter-<color>"; color dots need accessibilityLabel like "Sage notes".
- ColorDot.tsx — 24px circle, the tint fill + border-hairline, selected ring in ember (2px border-ember); "Default" variant = bg-card.
- ColorPicker.tsx — row of 6 ColorDots (Default + 5), value/onChange, testIDs "color-default", "color-<name>".
- NewNoteButton.tsx — 56×56, bg-ember, rounded-[22px] (or a radius class that equals 22), "+" in text-ember-ink 28px, shadow (check supported shadow classes/style), absolute bottom-right respecting bottom safe area (bottom-[calc(env(safe-area-inset-bottom)+16px)] if supported, else a style), accessibilityLabel "New note", testID "new-note", triggers Haptics impact if available (guard with isAvailable/try).
- EmptyState.tsx — centred, p-8, big muted glyph, headline + callout; props title, message.
- SectionLabel.tsx — overline 12px semibold uppercase tracking text-ink-muted, px-1 pb-2.

Add src/ui/Gallery.tsx: a component rendering every component in a few states (for visual QA), and src/ui/ui.test.tsx that opens a tiny harness entry src/ui/GalleryApp.tsx (which does `mount(Gallery)`) with `open("./src/ui/GalleryApp.tsx")` and asserts key texts/testIDs render in light and dark (`colorScheme`). Check test.d.ts for how `open` resolves paths.

Done when: `nsh check`, `nsh test`, and `nsh build src/ui/GalleryApp.tsx` (or the right invocation — see `nsh build --help`) are clean with NO `unknown class` warnings. Paste final output lines. Commit nothing. Report: components, prop signatures, any DESIGN.md spec you could not express in nsh and what you did instead.
