// The notes list's search field: a sunken pill with a magnifier, a controlled
// one-line input and a clear button that appears while there is a query.
import { Text, View } from "nsh";
import { Input } from "nsh/base";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  testID?: string;
}

export function SearchField(props: SearchFieldProps) {
  return (
    <View class="h-10 flex-row items-center gap-2 rounded-lg bg-sunken px-3">
      <Text
        class="text-[18px] leading-[20px] text-ink-muted"
        accessibilityElementsHidden
      >
        ⌕
      </Text>
      <Input
        class="h-10 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-muted"
        value={props.value}
        onChange={(event) => props.onChange(event.value)}
        placeholder="Search notes"
        testID={props.testID ?? "search"}
        accessibilityLabel="Search notes"
      />
      <If when={props.value.length > 0}>
        <View
          class="size-6 items-center justify-center rounded-full active:opacity-60"
          onPress={() => props.onChange("")}
          role="button"
          testID="search-clear"
          accessibilityLabel="Clear search"
        >
          <Text class="text-[17px] leading-[18px] text-ink-muted">×</Text>
        </View>
      </If>
    </View>
  );
}
