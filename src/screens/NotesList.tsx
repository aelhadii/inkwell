// The notes list: search and filters above a two-column grid, pinned notes in
// their own section first, then the rest by last edit. A floating ember "+"
// makes a note and opens it in the editor. Select mode replaces the "+" with a
// delete bar and turns card presses into selection toggles.
import { Keyboard, List, Text, View, cleanup, computed, effect, signal } from "nsh";
import type { Accessor } from "nsh";
import { NavPage } from "nsh/base";
import { noteDeleted, selection } from "../haptics";
import { isEmptyNote, notePreview, noteTitle, relativeTime, visibleNotes } from "../model";
import { nav } from "../nav";
import { addNote, notes, ready, removeNote, removeNotes, setColor, togglePin } from "../store";
import type { Note, NoteFilter } from "../types";
import {
  EmptyState,
  FilterChips,
  NewNoteButton,
  NoteCard,
  SearchField,
  SectionLabel,
  SelectionBar,
  Wordmark,
} from "../ui";
import { confirmDelete, confirmDeleteMany } from "./confirmDelete";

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
function NoteCell(props: {
  note: Accessor<Note>;
  now: Accessor<number>;
  selecting: Accessor<boolean>;
  selected: Accessor<boolean>;
  onPress: (note: Note) => void;
  onSelectMode: (note: Note) => void;
}) {
  return (
    <Each of={[props.note()]} key={(note) => noteMenuKey(note)}>
      {(note) => (
        <NoteCard
          title={() => noteTitle(note())}
          preview={() => notePreview(note())}
          dateLabel={() => relativeTime(note().updatedAt, props.now())}
          color={() => note().color}
          pinned={() => note().pinned}
          selecting={props.selecting}
          selected={props.selected}
          onPress={() => props.onPress(note())}
          onPin={() => togglePin(note().id)}
          onColor={(color) => setColor(note().id, color)}
          onDelete={() => removeWithConfirmation(note())}
          onSelectMode={() => props.onSelectMode(note())}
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

  /** Select mode is on: presses choose notes instead of opening them. */
  const selecting = signal(false);
  /** The chosen note ids, always replaced with a new array. */
  const selected = signal<readonly string[]>([]);

  // A note still blank is being written in the editor right now (or is about
  // to be discarded when it closes): it never shows in the list, so the grid
  // does not grow under the push and reflow under the pop.
  const written = computed(() => notes().filter((note) => !isEmptyNote(note)));
  const visible = computed(() => visibleNotes(written(), filter(), query()));
  const pinned = computed(() => visible().filter((note) => note.pinned));
  const rest = computed(() => visible().filter((note) => !note.pinned));
  const selectedCount = computed(() => selected().length);
  const isSelected = (id: string) => selected().includes(id);

  // Select All speaks about what the search and filter show, not the whole list.
  const allVisibleSelected = computed(() => {
    const shown = visible();
    return shown.length > 0 && shown.every((note) => isSelected(note.id));
  });

  // A selection cannot outlive the last note.
  effect(() => {
    if (selecting() && notes().length === 0) {
      selecting.set(false);
      selected.set([]);
    }
  });

  const enterSelect = () => {
    selecting.set(true);
  };

  const enterSelectWith = (id: string) => {
    selecting.set(true);
    selected.set([id]);
    selection();
  };

  const exitSelect = () => {
    selecting.set(false);
    selected.set([]);
  };

  const toggleSelected = (id: string) => {
    selection();
    selected.update((ids) =>
      ids.includes(id) ? ids.filter((chosen) => chosen !== id) : [...ids, id],
    );
  };

  const toggleAllVisible = () => {
    if (visible().length === 0) return;
    selection();
    if (allVisibleSelected()) {
      const shown = new Set(visible().map((note) => note.id));
      selected.update((ids) => ids.filter((id) => !shown.has(id)));
    } else {
      selected.update((ids) => [
        ...ids,
        ...visible()
          .map((note) => note.id)
          .filter((id) => !ids.includes(id)),
      ]);
    }
  };

  const deleteSelected = () => {
    const ids = selected();
    if (ids.length === 0) return;
    void confirmDeleteMany(ids.length).then((confirmed) => {
      if (!confirmed) return;
      removeNotes(ids);
      noteDeleted();
      selecting.set(false);
      selected.set([]);
    });
  };

  const openNote = (note: Note) => {
    if (selecting()) {
      toggleSelected(note.id);
      return;
    }
    // The card is a reading surface: put the search keyboard away first.
    Keyboard.dismiss();
    nav.push({ name: "editor", id: note.id });
  };

  const createNote = () => {
    // Nothing to add to until Storage has been read; the button is on screen
    // for that first frame.
    if (!ready()) return;
    const note = addNote();
    nav.push({ name: "editor", id: note.id });
  };

  const headerLeft = (
    <If
      when={selecting()}
      else={
        <If when={written().length > 0}>
          <View
            class="p-1 active:opacity-60"
            onPress={enterSelect}
            role="button"
            hitSlop={8}
            testID="select-mode"
            accessibilityLabel="Select notes"
          >
            <Text class="text-[17px] leading-[22px] font-semibold text-ember">Select</Text>
          </View>
        </If>
      }
    >
      <View
        class="p-1 active:opacity-60"
        onPress={exitSelect}
        role="button"
        hitSlop={8}
        testID="select-cancel"
        accessibilityLabel="Cancel selection"
      >
        <Text class="text-[17px] leading-[22px] font-semibold text-ember">Cancel</Text>
      </View>
    </If>
  );

  const headerRight = (
    <If
      when={selecting()}
      else={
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
    >
      <View
        class="p-1 active:opacity-60"
        onPress={toggleAllVisible}
        role="button"
        hitSlop={8}
        testID="select-all"
        accessibilityLabel={allVisibleSelected() ? "Deselect all notes" : "Select all notes"}
      >
        <Text class="text-[17px] leading-[22px] font-semibold text-ember">
          {allVisibleSelected() ? "Deselect All" : "Select All"}
        </Text>
      </View>
    </If>
  );

  const headerTitle = (
    <If when={selecting()} else={<Wordmark size={20} />}>
      <Text class="text-[17px] leading-[22px] font-semibold text-ink">
        {selectedCount() === 0 ? "Select Notes" : `${selectedCount()} Selected`}
      </Text>
    </If>
  );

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
                        <NoteCell
                          note={note}
                          now={now}
                          selecting={selecting}
                          selected={() => isSelected(note().id)}
                          onPress={openNote}
                          onSelectMode={(chosen) => enterSelectWith(chosen.id)}
                        />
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
      headerTitle={headerTitle}
      // No large title here, so tinting the bar buttons ember is safe.
      headerClass="bg-paper tint-ember"
      headerLeft={headerLeft}
      headerRight={headerRight}
      ios={{
        // Native bar buttons on iOS; the views of `headerLeft` / `headerRight`
        // stay the fallback elsewhere (and in headless tests). Every item reads
        // a signal, so the bar follows each enter and exit of select mode.
        headerLeftItems: selecting()
          ? [{ key: "select-cancel", label: "Cancel", onPress: exitSelect }]
          : written().length > 0
            ? [{ key: "select", label: "Select", onPress: enterSelect }]
            : [],
        headerRightItems: selecting()
          ? [
              {
                key: "select-all",
                label: allVisibleSelected() ? "Deselect All" : "Select All",
                onPress: toggleAllVisible,
              },
            ]
          : [{ key: "compose", systemItem: "compose", label: "New note", onPress: createNote }],
      }}
    >
      <View class="flex-1 bg-paper">
        <List
          each={rest()}
          keyExtractor={(note) => note.id}
          numColumns={2}
          estimatedItemSize={190}
          style={{ flex: 1 }}
          // The delete bar is taller than the floating button.
          contentStyle={{ padding: 16, paddingBottom: selecting() ? 128 : 96, gap: 8 }}
          header={header}
          empty={visible().length === 0 ? empty : undefined}
          keyboardDismissMode="interactive"
          testID="notes-list"
        >
          {(note) => (
            <NoteCell
              note={note}
              now={now}
              selecting={selecting}
              selected={() => isSelected(note().id)}
              onPress={openNote}
              onSelectMode={(chosen) => enterSelectWith(chosen.id)}
            />
          )}
        </List>

        <If when={selecting()} else={<NewNoteButton onPress={createNote} />}>
          <SelectionBar count={selectedCount()} onDelete={deleteSelected} />
        </If>
      </View>
    </NavPage>
  );
}
