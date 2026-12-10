// The overline label above a group of notes ("PINNED", "NOTES").
import { Text, View } from "nsh";

export interface SectionLabelProps {
  label: string;
}

export function SectionLabel(props: SectionLabelProps) {
  return (
    <View class="px-1 pb-2">
      <Text class="text-[12px] leading-[16px] font-semibold uppercase tracking-wider text-ink-muted">
        {props.label}
      </Text>
    </View>
  );
}
