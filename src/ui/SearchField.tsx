// The notes list's search field: a sunken pill with a magnifier, a controlled
// one-line input and a clear button that appears while there is a query.
import { Image, Text, View } from "nsh";
import type { InputRef } from "nsh";
import { Input } from "nsh/base";
import SearchIcon from "../../assets/icons/search.svg";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  testID?: string;
}

export function SearchField(props: SearchFieldProps) {
  let input: InputRef | undefined;

  /** Clears the query and keeps the caret in the field for the next search. */
  const clear = () => {
    props.onChange("");
    input?.focus();
  };

  return (
    <View class="h-10 flex-row items-center gap-2 rounded-lg bg-sunken px-3">
      <Image
        src={SearchIcon}
        class="size-[18px] tint-ink-muted"
        accessibilityElementsHidden
      />
      <Input
        ref={(node) => (input = node)}
        class="h-10 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-muted"
        value={props.value}
        onChange={(event) => props.onChange(event.value)}
        placeholder="Search notes"
        returnKeyType="search"
        testID={props.testID ?? "search"}
        accessibilityLabel="Search notes"
      />
      <If when={props.value.length > 0}>
        <View
          class="size-6 items-center justify-center rounded-full active:opacity-60"
          onPress={clear}
          role="button"
          hitSlop={10}
          testID="search-clear"
          accessibilityLabel="Clear search"
        >
          <Text class="text-[17px] leading-[18px] text-ink-muted">×</Text>
        </View>
      </If>
    </View>
  );
}
