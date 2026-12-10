// A 24-point colour swatch: the brighter swatch of a note tint inside a hairline
// ring, with a 2-point ember ring while it is chosen. The Default swatch is the
// card colour.
import { View } from "nsh";
import type { NoteColor } from "../types";
import { dotClass } from "./colors";

export interface ColorDotProps {
  /** `null` is the Default (card-coloured) swatch. */
  color: NoteColor | null;
  /** Draws the ember selection ring. */
  selected?: boolean;
  /** Makes the dot a button; without it the dot is only decoration. */
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

export function ColorDot(props: ColorDotProps) {
  return (
    <View
      class={`size-6 rounded-full border border-hairline ${dotClass(props.color)}`}
      classList={{ "border-2 border-ember": props.selected === true }}
      onPress={props.onPress}
      hitSlop={props.onPress === undefined ? undefined : 10}
      role={props.onPress ? "button" : undefined}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={
        props.selected === undefined ? undefined : { selected: props.selected }
      }
    />
  );
}
