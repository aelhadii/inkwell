// The floating ember "new note" button. Positioned bottom-right by itself: it is
// absolutely placed in the nearest positioned ancestor and keeps clear of the
// home indicator with `pb-[env(safe-area-inset-bottom)]` on its wrapper, which
// the platform updates natively (a style cannot take an env() length).
import { Text, View } from "nsh";
import { noteCreated } from "../haptics";

export interface NewNoteButtonProps {
  onPress: () => void;
}

export function NewNoteButton(props: NewNoteButtonProps) {
  const press = () => {
    noteCreated();
    props.onPress();
  };

  return (
    <View
      class="absolute right-0 bottom-0 left-0 items-end pb-[env(safe-area-inset-bottom)]"
      style={{ pointerEvents: "box-none" }}
    >
      <View class="p-4" style={{ pointerEvents: "box-none" }}>
        <View
          class="size-14 items-center justify-center rounded-[22px] bg-ember shadow-lg shadow-black/25 active:opacity-80"
          onPress={press}
          role="button"
          testID="new-note"
          accessibilityLabel="New note"
        >
          <Text class="text-[28px] leading-[30px] text-ember-ink">+</Text>
        </View>
      </View>
    </View>
  );
}
