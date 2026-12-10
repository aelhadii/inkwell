import { mount } from "nsh";
import { NavStack } from "nsh/base";
import { nav } from "./src/nav";
import type { Route } from "./src/nav";
import { Editor } from "./src/screens/Editor";
import { NotesList } from "./src/screens/NotesList";
import { load } from "./src/store";

function screen(route: Route) {
  if (route.name === "editor") return <Editor id={route.id} />;
  return <NotesList />;
}

function App() {
  // Idempotent: reads Storage once, seeds the welcome note on first launch.
  void load();
  return (
    <NavStack state={nav} class="flex-1 bg-paper">
      {(route) => screen(route)}
    </NavStack>
  );
}

mount(App);
