// The filter rail above the notes list: All, Pinned, then one dot per colour.
// Controlled by the screen's NoteFilter.
import { Scroll, Text, View } from "nsh";
import { NOTE_COLORS } from "../types";
import type { NoteFilter } from "../types";
import { COLOR_LABELS } from "./colors";
import { ColorDot } from "./ColorDot";

export interface FilterChipsProps {
  value: NoteFilter;
  onChange: (value: NoteFilter) => void;
}

interface ChipProps {
  label: string;
  selected: boolean;
  testID: string;
  onPress: () => void;
}

function Chip(props: ChipProps) {
  return (
    <View
      class="h-8 items-center justify-center rounded-lg px-3 active:opacity-70"
      classList={{
        "bg-ember-soft": props.selected,
        "bg-sunken": !props.selected,
      }}
      onPress={props.onPress}
      role="button"
      hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.selected }}
    >
      <Text class="text-[13px] leading-[18px] font-medium text-ink">
        {props.label}
      </Text>
    </View>
  );
}

export function FilterChips(props: FilterChipsProps) {
  return (
    <Scroll
      horizontal
      scrollbar={false}
      class="h-9 flex-none"
      contentClass="flex-row items-center gap-2"
    >
      <Chip
        label="All"
        selected={props.value.kind === "all"}
        testID="filter-all"
        onPress={() => props.onChange({ kind: "all" })}
      />
      <Chip
        label="Pinned"
        selected={props.value.kind === "pinned"}
        testID="filter-pinned"
        onPress={() => props.onChange({ kind: "pinned" })}
      />
      <Each of={NOTE_COLORS} key={(color) => color}>
        {(color) => (
          <ColorDot
            color={color()}
            selected={
              props.value.kind === "color" && props.value.color === color()
            }
            onPress={() => props.onChange({ kind: "color", color: color() })}
            testID={`filter-${color()}`}
            accessibilityLabel={`${COLOR_LABELS[color()]} notes`}
          />
        )}
      </Each>
    </Scroll>
  );
}
