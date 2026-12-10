// A centred empty state: a large quiet glyph, one headline and one callout.
import { Text, View } from "nsh";

export interface EmptyStateProps {
  title: string;
  message: string;
  /** The decorative glyph; a pencil by default. */
  glyph?: string;
}

export function EmptyState(props: EmptyStateProps) {
  return (
    <View class="flex-1 items-center justify-center gap-2 p-8">
      <Text
        class="text-[44px] leading-[48px] text-ink-muted"
        accessibilityElementsHidden
      >
        {props.glyph ?? "✎"}
      </Text>
      <Text class="text-center text-[17px] leading-[22px] font-semibold text-ink">
        {props.title}
      </Text>
      <Text class="text-center text-[15px] leading-[21px] text-ink-muted">
        {props.message}
      </Text>
    </View>
  );
}
