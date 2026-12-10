// A row of the six note colours (Default plus the five tints), used by the
// editor toolbar. Controlled: the screen owns the value.
import { View } from "nsh";
import { NOTE_COLORS } from "../types";
import type { NoteColor } from "../types";
import { COLOR_LABELS } from "./colors";
import { ColorDot } from "./ColorDot";

/** Default first, then the five tints in their contract order. */
const OPTIONS: readonly (NoteColor | null)[] = [null, ...NOTE_COLORS];

function dotTestID(color: NoteColor | null): string {
  return color === null ? "color-default" : `color-${color}`;
}

function dotLabel(color: NoteColor | null): string {
  return color === null ? "Default colour" : `${COLOR_LABELS[color]} colour`;
}

export interface ColorPickerProps {
  value: NoteColor | null;
  onChange: (color: NoteColor | null) => void;
}

export function ColorPicker(props: ColorPickerProps) {
  return (
    <View class="flex-row items-center gap-3">
      <Each of={OPTIONS} key={(color) => color ?? "default"}>
        {(color) => (
          <ColorDot
            color={color()}
            selected={props.value === color()}
            onPress={() => props.onChange(color())}
            testID={dotTestID(color())}
            accessibilityLabel={dotLabel(color())}
          />
        )}
      </Each>
    </View>
  );
}
