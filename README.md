# Inkwell

*Quiet paper, one warm ember.* A small, offline notes app for iPhone, written in TSX with [nsh](https://nsh.dev) and rendered with native UIKit.

<p>
  <img src="docs/screenshots/light.png" width="260" alt="Inkwell notes list in light mode">
  <img src="docs/screenshots/dark.png" width="260" alt="Inkwell notes list in dark mode">
</p>

## Features

- Two-column grid of even note cards, pinned notes first, then newest edits.
- Search across titles and bodies (accent-insensitive) and filter by pinned or colour.
- Editor with autosave as you type, plus a native **Done** that saves and closes.
- Long-press a card to pin, recolour or delete it. Deletes ask first.
- Five note colours, light and dark themes, haptics, VoiceOver labels.
- Everything stays on the device (`Storage`, JSON).

## Design

Inkwell has its own small design system: warm paper surfaces, one ember accent, five soft tints, the iOS type ramp, and an OpenMono wordmark. See [`DESIGN.md`](DESIGN.md). The tokens live in [`theme.json`](theme.json) (shadcn `cssVars` format), so components only ever use classes like `bg-paper`, `text-ink` and `bg-ember`.

## Develop

Requirements: macOS with Xcode (for the simulator) and nsh 0.9.

```sh
curl -fsSL https://nsh.dev/install.sh | sh   # installs nsh to ~/.nsh

nsh run . --target ios      # iOS simulator with hot reload
nsh check                   # TypeScript check
nsh test                    # headless tests
nsh build .                 # bundle (warns on unknown Tailwind classes)
```

```
App.tsx              mount + navigation stack
src/types.ts         Note, NoteColor, NoteFilter (the shared contract)
src/model.ts         pure logic: sort, search, filter, titles, relative dates
src/store.ts         reactive store, debounced persistence in Storage
src/ui/              Inkwell components (NoteCard, SearchField, FilterChips, …)
src/screens/         NotesList and Editor
assets/fonts/        OpenMono Bold (wordmark) and its licence
scripts/             install-device.sh, make-icon.swift
```

`AGENTS.md` is the guide for coding agents working on the repo. `PLAN.md` and `docs/specs/` record how the app was planned and built.

## Run on your iPhone

- **Free Apple ID:** see "Run on your own iPhone without a paid account" in [`RELEASE.md`](RELEASE.md), then run `scripts/install-device.sh`. Re-run it every 7 days.
- **TestFlight:** see [`RELEASE.md`](RELEASE.md). You need an Apple Developer Program membership and your own bundle ID in `nsh.json`.

## How it was built

Claude Code planned the app, designed the Inkwell system, and coordinated the work. The data layer, UI kit, screens and polish pass were written by [opencode](https://opencode.ai) workers running DeepSeek Flash, dispatched through Orca. Claude reviewed each step and checked it in the simulator and on a real iPhone.

## Credits

- [nsh](https://nsh.dev) by Longbridge (Apache-2.0).
- OpenMono by Anomaly, based on Iosevka (SIL Open Font License 1.1; see `assets/fonts/OpenMono-OFL.txt`).

## License

[MIT](LICENSE) for the code. The bundled OpenMono font keeps its own licence, the SIL Open Font License 1.1 (`assets/fonts/OpenMono-OFL.txt`).
