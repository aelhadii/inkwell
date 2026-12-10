# Inkwell

*Quiet paper, one warm ember. A notes app that gets out of the way of your words.*

Inkwell is the design system for an iOS notes app built with nsh (TSX on native UIKit). It is a small, deliberate system: warm neutral surfaces, a single accent, five soft note tints, and the iOS system type ramp. Every value here maps 1:1 to the app's `theme.json` (shadcn `cssVars` format), so `class="bg-paper text-ink"` in TSX uses exactly these tokens.

## Principles

1. **Words first.** Chrome recedes; the note is the loudest thing on screen. No decoration that competes with text.
2. **One accent.** `ember` marks the single most important action or state on a screen (new note, pinned, the caret). Never two ember things fighting.
3. **Borders, not shadows.** Cards are flat with a 1px `hairline`. The only shadow in the system is `shadow-float` on the new-note button.
4. **Calm colour.** Note tints are pale in light mode and deep in dark mode; ink text always reads on them. Colour is a label the user picks, never a status.
5. **Native feel.** System font, large titles, swipe-back, sheets with detents, haptics on create/delete. Respect Dynamic Type and Reduce Motion.

## Voice

Short, friendly, lowercase-free sentence case. Empty states invite, never scold: "Nothing here yet. Tap + to write your first note." Destructive confirms name the thing: "Delete “Groceries”?" with "Delete" / "Cancel".

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | #FAF7F2 | #121110 | App background |
| `card` | #FFFFFF | #1C1A18 | Default note card, sheets |
| `ink` | #1F1B17 | #F3EEE7 | Primary text |
| `ink-muted` | #6E655C | #A59C92 | Dates, previews, placeholders |
| `sunken` | #F2EDE5 | #24211E | Search field, segmented control |
| `hairline` | #E8E1D7 | #2C2926 | 1px dividers and card outlines |
| `ember` | #C2410C | #F28B5B | The accent |
| `ember-ink` | #FFFFFF | #1A0E08 | Text on ember |
| `ember-soft` | #FBE6DA | #3A2418 | Selected chip, search highlight |
| `danger` | #B42318 | #F97066 | Delete only |
| `danger-ink` | #FFFFFF | #1A0E08 | Text on danger (6.6:1 / 6.8:1) |
| `tint-sand/sage/sky/rose/lilac` | pale | deep | User-chosen note colours (card fills) |
| `swatch-sand/sage/sky/rose/lilac` | mid | mid-bright | The colour dots in filters and the picker; brighter than the tints so the five stay distinct in dark mode |

Contrast is checked: ink-muted is ≥4.6:1 on every surface and tint in both themes; ember on paper is 4.85:1 (light) and 7.7:1 (dark).

In the app, these are also exposed under shadcn names so `nsh/base` components theme themselves: `background`=paper, `foreground`=ink, `primary`=ember, `primary-foreground`=ember-ink, `muted`=sunken, `muted-foreground`=ink-muted, `accent`=ember-soft, `border`/`input`=hairline, `ring`=ember, `destructive`=danger, `card`, `popover`=card.

## Type

System font (SF Pro) throughout, iOS ramp: `large-title` 34/41 bold for screen titles, `title` 24/30 bold for the note title, `headline` 17/22 semibold for card titles, `editor` 18/28 for the note body, `callout` 15/21 for card previews (max 3 lines), `footnote` 13/18 medium for dates, `overline` 12/16 semibold caps for section labels (PINNED, NOTES).

**Wordmark:** the app name "Inkwell" is set in **OpenMono Bold** (Anomaly's monospace typeface, the one opencode.ai uses for its titles; SIL OFL 1.1, file and licence in `assets/fonts/`), 20px in the navigation bar, followed by a 3px ember caret. OpenMono is for the wordmark only; all reading text stays SF Pro.

## Space and shape

4-pt grid: `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16 (screen margin, card padding), `space-6` 24, `space-8` 32. Radii: `radius-sm` 8 (chips, search), `radius-md` 14 (cards; the theme's `--radius`), `radius-lg` 22 (floating button, dialogs).

## Components (as built in the app)

- **NoteCard** — `bg-card` (or the note's tint), `rounded-(--radius)`, 1px `border-hairline`, padding 16. Title `headline` 1 line; preview `callout ink-muted` in a fixed 3-line box (every card the same height, so the grid stays even); footer `footnote ink-muted` relative date + pin glyph in ember. Long-press opens a context menu: Pin/Unpin, Colour, Delete.
- **NoteGrid** — two-column masonry-feel grid on phone (`List numColumns={2}`), gap 8; pinned section first under an `overline` label.
- **SearchField** — `bg-sunken`, `radius-sm`, height 40, magnifier glyph, placeholder "Search notes".
- **FilterChips** — All / Pinned / colour dots. Selected chip `bg-ember-soft text-ink`.
- **Header** — paper-coloured bar, centred Wordmark as the title; trailing native `compose` bar button (new note). Editor header: native Done (saves, dismisses keyboard, returns), pin, trash.
- **Select mode** — header Select (or long-press → Select) enters it; cards toggle with an ember check circle and 2px ember ring; header shows Cancel · “N Selected” · Select All; **SelectionBar** replaces the + with a full-width `bg-danger text-danger-ink` “Delete (N)” that confirms “Delete N notes?”.
- **NewNoteButton** — 56×56, `bg-ember`, `radius-lg`, `shadow-float`, bottom-right above the safe area, "+" in ember-ink. Haptic on press.
- **Editor** — `NavPage` with transparent header; title input `title`, body multiline input `editor`, colour picker row of 6 dots (default + 5 tints) in a bottom toolbar; autosaves 400ms after typing stops; shows "Edited 2m ago".
- **EmptyState** — centred, `space-8` padding, a large muted glyph, one headline, one callout line.

## Motion

Short and physical: 200ms ease-out for list inserts (`LayoutAnimation`), native push/pop, sheets with grabber. Respect Reduce Motion (skip non-essential animation).
