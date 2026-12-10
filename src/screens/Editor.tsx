// The note editor: a title line and a growing body, saved as you type. The
// header holds pin and delete; the footer shows when it was last edited and the
// colour picker. An empty note is discarded when the page is left.
import { Keyboard, Scroll, Text, View, cleanup, computed, effect, signal, untracked } from "nsh";
import type { InputRef } from "nsh";
import { Input, NavPage } from "nsh/base";
import { Haptics } from "nsh/mobile";
import { isEmptyNote, noteTitle, relativeTime } from "../model";
import { nav } from "../nav";
import { flush, getNote, removeNote, setColor, togglePin, updateNote } from "../store";
import { ColorPicker } from "../ui";
import { confirmDelete } from "./confirmDelete";

/** How often "Edited 2m ago" refreshes while the editor is open. */
const DATE_REFRESH = 60_000;

/** The body starts tall enough to write into and grows with its text. */
const BODY_MIN_HEIGHT = 300;

function notifyDeleted(): void {
  try {
    Haptics.notification("warning");
  } catch {
    // No haptics on this platform.
  }
}

export function Editor(props: { id: string }) {
  // Read once: the inputs own the text from here on, and every edit reaches the
  // store, which is what re-renders the list behind this page.
  const initial = untracked(() => getNote(props.id));
  const title = signal(initial?.title ?? "");
  const body = signal(initial?.body ?? "");
  const bodyHeight = signal(0);
  const now = signal(Date.now());
  let bodyInput: InputRef | undefined;
  /** Set right before an app-driven pop, so the "note disappeared" watcher stays quiet. */
  let leaving = false;

  const timer = setInterval(() => now.set(Date.now()), DATE_REFRESH);
  cleanup(() => clearInterval(timer));

  const note = computed(() => getNote(props.id));
  const pinned = computed(() => getNote(props.id)?.pinned === true);

  // The user handed the page back (back button, swipe) or the route was popped
  // from code: the page leaves the stack and this cleanup runs. A note with no
  // words is discarded, and anything pending is written now.
  cleanup(() => {
    // The page is going: discarding an empty note below must not trip the
    // "note disappeared, pop" watcher into a second pop mid-transition.
    leaving = true;
    const current = getNote(props.id);
    if (current !== undefined && isEmptyNote(current)) removeNote(props.id);
    void flush();
  });

  // A note deleted elsewhere (or by the header's Delete) leaves the page: pop.
  effect(() => {
    if (note() === undefined && !leaving) nav.pop();
  });

  const onTitle = ({ value }: { value: string }) => {
    title.set(value);
    updateNote(props.id, { title: value });
  };

  const onBody = ({ value }: { value: string }) => {
    body.set(value);
    updateNote(props.id, { body: value });
  };

  const togglePinned = () => {
    if (getNote(props.id) === undefined) return;
    try {
      Haptics.selection();
    } catch {
      // No haptics on this platform.
    }
    togglePin(props.id);
  };

  const askDelete = () => {
    const current = getNote(props.id);
    if (current === undefined) return;
    void confirmDelete(noteTitle(current)).then((confirmed) => {
      if (!confirmed) return;
      leaving = true;
      removeNote(props.id);
      notifyDeleted();
      nav.pop();
    });
  };

  /** Done: write now, put the keyboard away and go back. Autosave already kept
   * every keystroke, so this is the reassuring explicit save people expect. */
  const done = () => {
    Keyboard.dismiss();
    void flush();
    try {
      Haptics.notification("success");
    } catch {
      // No haptics on this platform.
    }
    nav.pop();
  };

  const headerRight = (
    <View class="flex-row items-center gap-4">
      <View
        class="p-1 active:opacity-60"
        onPress={done}
        role="button"
        testID="done"
        accessibilityLabel="Done"
      >
        <Text class="text-[17px] leading-[22px] font-semibold text-ember">Done</Text>
      </View>
      <View
        class="p-1 active:opacity-60"
        onPress={togglePinned}
        role="button"
        testID="pin-toggle"
        accessibilityLabel={pinned() ? "Unpin note" : "Pin note"}
      >
        <Text
          class={`text-[18px] leading-[22px] ${pinned() ? "text-ember" : "text-ink-muted"}`}
          accessibilityElementsHidden
        >
          ⚑
        </Text>
      </View>
      <View
        class="p-1 active:opacity-60"
        onPress={askDelete}
        role="button"
        testID="delete-note"
        accessibilityLabel="Delete note"
      >
        <Text class="text-[18px] leading-[22px] text-danger" accessibilityElementsHidden>
          🗑
        </Text>
      </View>
    </View>
  );

  return (
    <NavPage
      title=""
      headerRight={headerRight}
      headerClass="bg-paper text-ink tint-ember"
      ios={{
        // Native bar buttons on iOS; the views of `headerRight` stay the
        // fallback elsewhere (and in headless tests).
        headerRightItems: [
          { key: "done", systemItem: "done", label: "Done", onPress: done },
          {
            key: "pin",
            symbol: pinned() ? "pin.fill" : "pin",
            label: pinned() ? "Unpin note" : "Pin note",
            onPress: togglePinned,
          },
          { key: "delete", symbol: "trash", label: "Delete note", onPress: askDelete },
        ],
      }}
    >
      <If when={note()}>
        {(current) => (
          <Scroll
            class="flex-1 bg-paper"
            contentClass="gap-4 p-4 pb-8"
            keyboardDismissMode="interactive"
          >
            <Input
              value={title()}
              onChange={onTitle}
              placeholder="Title"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmit={() => bodyInput?.focus()}
              class="text-[24px] leading-[30px] font-bold text-ink placeholder:text-ink-muted"
              testID="note-title"
              accessibilityLabel="Note title"
            />
            <Input
              ref={(node) => (bodyInput = node)}
              multiline
              value={body()}
              onChange={onBody}
              placeholder="Start writing…"
              onContentSizeChange={({ size }) => bodyHeight.set(size.height)}
              style={{ height: Math.max(bodyHeight(), BODY_MIN_HEIGHT) }}
              class="text-[18px] leading-[28px] text-ink placeholder:text-ink-muted"
              testID="note-body"
              accessibilityLabel="Note body"
            />
            <View class="flex-row items-center justify-between border-t border-hairline pt-3">
              <Text class="text-[13px] leading-[18px] text-ink-muted">
                Edited {relativeTime(current().updatedAt, now())}
              </Text>
              <ColorPicker
                value={current().color}
                onChange={(color) => setColor(props.id, color)}
              />
            </View>
          </Scroll>
        )}
      </If>
    </NavPage>
  );
}
