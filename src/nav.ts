// The app's one navigation stack: the notes list at the root and one editor
// page per opened note. Pages stay mounted while their route is in the stack,
// so an editor re-opens exactly as it was left.
import { createNavStack } from "nsh/base";

export type Route = { name: "list" } | { name: "editor"; id: string };

export const nav = createNavStack<Route>([{ name: "list" }]);
