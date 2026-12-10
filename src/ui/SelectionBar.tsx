// The bar that takes the floating "+" button's place while selecting notes: one
// full-width destructive Delete button naming how many notes it will remove.
// It is pinned to the bottom, with its content above the home indicator, by the
// same absolute wrapper the new-note button uses.
import { Text, View } from "nsh";

export interface SelectionBarProps {
  /** How many notes are selected; 0 mutes and disables the button. */
  count: number;
  onDelete: () => void;
}

export function SelectionBar(props: SelectionBarProps) {
  const disabled = () => props.count === 0;
  const label = () => (props.count === 1 ? "Delete 1 note" : `Delete ${props.count} notes`);

  return (
    <View class="absolute right-0 bottom-0 left-0 bg-card pb-[env(safe-area-inset-bottom)]">
      <View class="border-t border-hairline px-4 py-3">
        <View
          class="h-11 items-center justify-center rounded-lg bg-danger active:opacity-80"
          classList={{ "opacity-40": disabled() }}
          onPress={() => {
            if (disabled()) return;
            props.onDelete();
          }}
          role="button"
          disabled={disabled()}
          testID="delete-selected"
          accessibilityLabel={label()}
        >
          <Text class="text-[17px] leading-[22px] font-semibold text-danger-ink">
            Delete ({props.count})
          </Text>
        </View>
      </View>
    </View>
  );
}
