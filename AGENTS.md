# Inkwell — agent guide

Inkwell is an iOS notes app written with **nsh** (https://nsh.dev/docs/), v0.9.0. You write TSX; nsh renders it with native UIKit views. There is **no React, no DOM, no Node, no npm**. Read `PLAN.md` for the architecture and `DESIGN.md` for the design system.

## Ground truth for APIs

`.nsh/types/nsh/*.d.ts` are the generated declarations of every API you may use (`index.d.ts` = `"nsh"`, `base.d.ts` = `"nsh/base"`, `mobile.d.ts` = `"nsh/mobile"`, `test.d.ts` = `"nsh/test"`, `tokens.d.ts` = theme tokens). **Grep them before using any prop or function.** Never guess a prop name. If you need prose, fetch https://nsh.dev/docs/<page> (navigation, lists, forms-and-keyboard, reactivity, testing-and-trace, styling, tailwind, animation).

## Commands (run from the repo root; nsh is at ~/.local/bin/nsh)

```sh
export PATH="$HOME/.local/bin:$PATH"
nsh check          # TypeScript check — must be clean
nsh test           # headless tests (*.test.tsx / *.test.ts) — must pass
nsh build .        # bundle; prints `warn ... unknown class` for bad Tailwind classes — must have no warnings
```
Xcode is installed. The coordinator runs the simulator (`nsh run . --target ios`); workers should not start it, or `nsh package`.

## Rules that bite (from the nsh docs)

- Components run **once** (Solid-style signals, no virtual DOM). Read signals inside JSX expressions or closures: `{count()}`, never `const c = count()` at the top of a component.
- Never destructure props; read `props.x` where used, or use `split`.
- Signals: `const s = signal(0); s(); s.set(1); s.update(n => n + 1)`. Arrays/objects are immutable: write a new array, never `push`. Derived values use `computed`, not an effect that sets a signal.
- All text must be inside `<Text>`. Bare text in `<View>` is a build error.
- Layout is flexbox; a `View` stacks children in a **column** by default. `class="flex-row"` for rows.
- `Each`, `If` are globals (no import). `<Each of={arr()} key={(n: Note) => n.id}>{(item, index) => …}</Each>`; `item` and `index` are accessors: call `item()`.
- `List` (from `"nsh"`) for the notes list: `each`, `keyExtractor`, `numColumns`, `estimatedItemSize`, `header`, `empty`, `contentClass`. Its row function runs once per **recycled cell**: read `item().title` inside JSX, never cache it.
- Navigation: `createNavStack<Route>([...])`, `<NavStack state={nav}>{(route) => …}</NavStack>`, `<NavPage title=… headerLargeTitle headerRight=…>` from `"nsh/base"`. `nav.push(route)`, `nav.pop()`.
- Inputs: `Input` from `"nsh/base"`: `value`, `onChange={({ value }) => …}`, `placeholder`, `multiline`, `onSubmit`, `testID`. Multiline grows only if you feed `onContentSizeChange` into its height.
- Dialogs: `await AlertDialog.show({ title, description, actions: [{ id, label, role }] })` returns `{ action }`.
- Context menu (long-press on iOS): `ContextMenu` from `"nsh/base"` — check its props in `base.d.ts`.
- Storage: `Storage` from `"nsh"`, async, string values only (store JSON), 5 MB cap. Tests seed it with `open("./App.tsx", { storage: { [key]: "…" } })`.
- Haptics: `Haptics` from `"nsh/mobile"` (check `mobile.d.ts`).
- Do not put `bg-*`/`text-*` in a `NavPage` `headerClass` on a page with `headerLargeTitle`: it hides the large title on iOS.
- With a large title or a scrolling page, the scroll view (List/Scroll) must be the page's main content: put search fields etc. in the List `header`, or they end up under the navigation bar.
- Safe areas: `pt-[env(safe-area-inset-top)]`, `pb-[env(safe-area-inset-bottom)]`. Inside a `NavPage` the system header handles the top.
- Unsupported Tailwind: `peer-*`, `before:`/`after:`, arbitrary properties. Unknown classes are build warnings — fix them.

## Styling = Inkwell tokens only

Use the theme tokens as Tailwind colours: `bg-paper`, `bg-card`, `text-ink`, `text-ink-muted`, `bg-sunken`, `border-hairline`, `bg-ember`, `text-ember`, `text-ember-ink`, `bg-ember-soft`, `text-danger`, `bg-tint-sand|sage|sky|rose|lilac`. shadcn aliases (`bg-background`, `text-foreground`, `bg-primary`…) exist too, but prefer the Inkwell names. Radius: `rounded-(--radius)` (14), `rounded-lg`/`rounded-xl` for the others. **No hex colours in components.** In code, `token("ember")` from `"nsh"` gives the current value.

## Testing

Tests use `nsh/test`: `const app = await open("./App.tsx", { storage, colorScheme, clock })`, then `app.press("id:…" | "text:…")`, `app.type(sel, text)`, `app.waitFor(sel)`, `app.texts()`, `app.shows(text)`. Give interactive views a `testID` and icon-only buttons an `accessibilityLabel`. Pure logic goes in `src/*.test.ts` files.

## Do

- Stay inside the files your task names. Do not edit `src/types.ts`, `theme.json`, `nsh.json`, `AGENTS.md`, `PLAN.md`, `DESIGN.md`.
- Finish with `nsh check`, `nsh test`, `nsh build .` all clean, and report their output.
