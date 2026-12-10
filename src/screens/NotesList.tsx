// The notes list: search and filters above a two-column grid, pinned notes in
// their own section first, then the rest by last edit. A floating ember "+"
// makes a note and opens it in the editor.
import { Keyboard, List, Text, View, cleanup, computed, signal } from "nsh";
import type { Accessor } from "nsh";
import { NavPage } from "nsh/base";
import { noteDeleted } from "../haptics";
import { isEmptyNote, notePreview, noteTitle, relativeTime, visibleNotes } from "../model";
import { nav } from "../nav";
import { addNote, notes, ready, removeNote, setColor, togglePin } from "../store";
import type { Note, NoteFilter } from "../types";
import {
  EmptyState,
  FilterChips,
  NewNoteButton,
  NoteCard,
  SearchField,
  SectionLabel,
  Wordmark,
} from "../ui";
import { confirmDelete } from "./confirmDelete";

/** How often the relative dates ("2m ago") refresh while the list is open. */
const DATE_REFRESH = 60_000;

function removeWithConfirmation(note: Note): void {
  void confirmDelete(noteTitle(note)).then((confirmed) => {
    if (!confirmed) return;
    removeNote(note.id);
    noteDeleted();
  });
}

/**
 * One card, wired to the store. `note` is an accessor because both the list's
 * recycled cells and the pinned section's rows hand over a value that changes
 * in place; every label is read inside JSX so a reused cell follows its note.
 *
 * NoteCard builds its context menu once, from the pin and colour it had when it
 * was made, so the card is remade when either changes — and when a recycled cell
 * moves to another note. That keeps Pin/Unpin and the checked colour true.
 */
function NoteCell(props: { note: Accessor<Note>; now: Accessor<number> }) {
  return (
    <Each of={[props.note()]} key={(note) => noteMenuKey(note)}>
      {(note) => (
        <NoteCard
          title={() => noteTitle(note())}
          preview={() => notePreview(note())}
          dateLabel={() => relativeTime(note().updatedAt, props.now())}
          color={() => note().color}
          pinned={() => note().pinned}
          onPress={() => {
            // The card is a reading surface: put the search keyboard away first.
            Keyboard.dismiss();
            nav.push({ name: "editor", id: note().id });
          }}
          onPin={() => togglePin(note().id)}
          onColor={(color) => setColor(note().id, color)}
          onDelete={() => removeWithConfirmation(note())}
        />
      )}
    </Each>
  );
}

/** Everything NoteCard's menu depends on, so a change makes a fresh card. */
function noteMenuKey(note: Note): string {
  return `${note.id}:${note.pinned ? "1" : "0"}:${note.color ?? "none"}`;
}

/** Splits notes into rows of two for the pinned grid inside the list header. */
function rowsOfTwo(noteList: Note[]): Note[][] {
  const rows: Note[][] = [];
  for (let index = 0; index < noteList.length; index += 2) {
    rows.push(noteList.slice(index, index + 2));
  }
  return rows;
}

export function NotesList() {
  const query = signal("");
  const filter = signal<NoteFilter>({ kind: "all" });
  /** Refreshed on a timer so "Just now" / "2m ago" stay true while open. */
  const now = signal(Date.now());
  const timer = setInterval(() => now.set(Date.now()), DATE_REFRESH);
  cleanup(() => clearInterval(timer));

  // A note still blank is being written in the editor right now (or is about
  // to be discarded when it closes): it never shows in the list, so the grid
  // does not grow under the push and reflow under the pop.
  const written = computed(() => notes().filter((note) => !isEmptyNote(note)));
  const visible = computed(() => visibleNotes(written(), filter(), query()));
  const pinned = computed(() => visible().filter((note) => note.pinned));
  const rest = computed(() => visible().filter((note) => !note.pinned));

  const createNote = () => {
    // Nothing to add to until Storage has been read; the button is on screen
    // for that first frame.
    if (!ready()) return;
    const note = addNote();
    nav.push({ name: "editor", id: note.id });
  };

  // The pinned section lives in the List's header as an ordinary two-column
  // row stack. A flat two-column List cannot carry a heading partway through its
  // own items, and two stacked Lists would fight for the page's height; a header
  // cell scrolls with the items and keeps one scroll view for the whole page.
  const header = (
    <View class="gap-2">
      <View class="gap-2 pb-2">
        <SearchField value={query()} onChange={query.set} />
        <FilterChips value={filter()} onChange={filter.set} />
      </View>
      <If when={pinned().length > 0}>
        <View>
          <SectionLabel label="Pinned" />
          <View class="gap-2">
            <Each of={rowsOfTwo(pinned())} key={(row) => row.map((note) => note.id).join("|")}>
              {(row) => (
                <View class="flex-row items-start gap-2">
                  <Each of={row()} key={(note) => note.id}>
                    {(note) => (
                      <View class="flex-1">
                        <NoteCell note={note} now={now} />
                      </View>
                    )}
                  </Each>
                  <If when={row().length < 2}>
                    <View class="flex-1" />
                  </If>
                </View>
              )}
            </Each>
          </View>
        </View>
      </If>
      <If when={rest().length > 0}>
        <SectionLabel label="Notes" />
      </If>
    </View>
  );

  // With a large title the content scrolls under the header, and only the
  // scroll view gets the inset below it: so search and filters live in the
  // List's header and the empty states in its `empty` slot, one scroll view
  // for the whole page.
  const empty = (
    <If when={ready()}>
      <EmptyState
        title={written().length === 0 ? "Nothing here yet" : "No matches"}
        message={
          written().length === 0 ? "Tap + to write your first note." : "Try another word or filter."
        }
      />
    </If>
  );

  return (
    <NavPage
      title=""
      headerTitle={<Wordmark size={20} />}
      headerClass="bg-paper"
      headerRight={
        <View
          class="p-1 active:opacity-60"
          onPress={createNote}
          role="button"
          hitSlop={8}
          testID="compose"
          accessibilityLabel="New note"
        >
          <Text class="text-[17px] leading-[22px] font-semibold text-ember">New</Text>
        </View>
      }
      ios={{
        headerRightItems: [{ key: "compose", systemItem: "compose", label: "New note", onPress: createNote }],
      }}
    >
      <View class="flex-1 bg-paper">
        <List
          each={rest()}
          keyExtractor={(note) => note.id}
          numColumns={2}
          estimatedItemSize={190}
          style={{ flex: 1 }}
          contentStyle={{ padding: 16, paddingBottom: 96, gap: 8 }}
          header={header}
          empty={visible().length === 0 ? empty : undefined}
          keyboardDismissMode="interactive"
          testID="notes-list"
        >
          {(note) => <NoteCell note={note} now={now} />}
        </List>

        <NewNoteButton onPress={createNote} />
      </View>
    </NavPage>
  );
}
