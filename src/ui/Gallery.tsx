// A visual QA gallery: every Inkwell component in a few states. Not part of the
// app; `GalleryApp.tsx` mounts it and `ui.test.tsx` opens that entry in light and
// dark. Interactions here only update the readout texts, so the kit can be
// exercised without the store.
import { Scroll, Text, View, signal } from "nsh";
import type { NoteColor, NoteFilter } from "../types";
import { COLOR_LABELS } from "./colors";
import { ColorDot } from "./ColorDot";
import { ColorPicker } from "./ColorPicker";
import { EmptyState } from "./EmptyState";
import { FilterChips } from "./FilterChips";
import { NewNoteButton } from "./NewNoteButton";
import { NoteCard } from "./NoteCard";
import { SearchField } from "./SearchField";
import { SectionLabel } from "./SectionLabel";

function filterLabel(filter: NoteFilter): string {
  if (filter.kind === "all") return "All";
  if (filter.kind === "pinned") return "Pinned";
  return COLOR_LABELS[filter.color];
}

export function Gallery() {
  const search = signal("");
  const filter = signal<NoteFilter>({ kind: "all" });
  const picked = signal<NoteColor | null>(null);
  const action = signal("none");
  const created = signal(0);
  const pinned = signal(false);
  const cardColor = signal<NoteColor | null>(null);

  return (
    <View class="flex-1 bg-paper">
      <Scroll class="flex-1" contentClass="gap-4 p-4 pb-24">
        <Text class="text-[34px] leading-[41px] font-bold text-ink">
          Inkwell kit
        </Text>
        <Text class="text-[15px] leading-[21px] text-ink-muted">
          Every component, in light and dark.
        </Text>

        <SectionLabel label="Search" />
        <SearchField value={search()} onChange={search.set} />

        <SectionLabel label="Filters" />
        <FilterChips value={filter()} onChange={filter.set} />
        <Text testID="gallery-filter" class="text-[13px] leading-[18px] text-ink-muted">
          Filter: {filterLabel(filter())}
        </Text>

        <SectionLabel label="Pinned" />
        <NoteCard
          title={() => "Weekend ideas"}
          preview={() => "Hike the coastal path, then coffee at the little place by the harbour."}
          dateLabel={() => "Edited yesterday"}
          color={() => "sand"}
          pinned={() => true}
          onPress={() => action.set("Weekend ideas")}
          onPin={() => action.set("Pin toggled")}
          onDelete={() => action.set("Delete Weekend ideas")}
          onColor={(color) => {
            action.set(color === null ? "Colour default" : `Colour ${color}`);
          }}
          testID="note-weekend"
        />

        <SectionLabel label="Notes" />
        <NoteCard
          title={() => "Groceries"}
          preview={() => "Milk, eggs, bread — and something for dinner."}
          dateLabel={() => "Edited 2m ago"}
          color={cardColor}
          pinned={pinned}
          onPress={() => action.set("Groceries")}
          onPin={() => {
            pinned.update((value) => !value);
            action.set("Pin toggled");
          }}
          onDelete={() => action.set("Delete Groceries")}
          onColor={(color) => {
            cardColor.set(color);
            action.set(color === null ? "Colour default" : `Colour ${color}`);
          }}
          testID="note-groceries"
        />
        <View class="flex-row items-start gap-2">
          <View class="flex-1">
            <NoteCard
              title={() => "A quiet thought"}
              preview={() => ""}
              dateLabel={() => "Edited 3d ago"}
              color={() => "lilac"}
              pinned={() => false}
              onPress={() => action.set("A quiet thought")}
              onPin={() => action.set("Pin toggled")}
              onDelete={() => action.set("Delete A quiet thought")}
              onColor={(color) => {
                action.set(color === null ? "Colour default" : `Colour ${color}`);
              }}
              testID="note-thought"
            />
          </View>
          <View class="flex-1">
            <NoteCard
              title={() => "Sky list"}
              preview={() => "Pack light. Bring the good camera."}
              dateLabel={() => "Edited last week"}
              color={() => "sky"}
              pinned={() => false}
              onPress={() => action.set("Sky list")}
              onPin={() => action.set("Pin toggled")}
              onDelete={() => action.set("Delete Sky list")}
              onColor={(color) => {
                action.set(color === null ? "Colour default" : `Colour ${color}`);
              }}
              testID="note-sky"
            />
          </View>
        </View>
        <Text testID="gallery-action" class="text-[13px] leading-[18px] text-ink-muted">
          Last action: {action()}
        </Text>

        <SectionLabel label="Colour picker" />
        <ColorPicker
          value={picked()}
          onChange={(color) => {
            picked.set(color);
            action.set(color === null ? "Colour default" : `Colour ${color}`);
          }}
        />
        <Text testID="gallery-color" class="text-[13px] leading-[18px] text-ink-muted">
          Colour: {picked() === null ? "default" : picked()}
        </Text>

        <SectionLabel label="Colour dots" />
        <View class="flex-row items-center gap-3">
          <ColorDot color={null} accessibilityLabel="Default swatch" />
          <ColorDot color="sage" selected accessibilityLabel="Sage swatch" />
          <ColorDot
            color="sky"
            testID="dot-sky"
            accessibilityLabel="Sky swatch"
            onPress={() => action.set("Sky swatch")}
          />
        </View>

        <SectionLabel label="Empty state" />
        <View class="h-56 overflow-hidden rounded-(--radius) border border-hairline bg-card">
          <EmptyState
            title="Nothing here yet"
            message="Tap + to write your first note."
          />
        </View>

        <Text testID="gallery-new-note" class="text-[13px] leading-[18px] text-ink-muted">
          New notes: {created()}
        </Text>
      </Scroll>

      <NewNoteButton onPress={() => created.update((count) => count + 1)} />
    </View>
  );
}
