// A note card for the notes list. It long-presses into the iOS system context
// menu (select, pin, colour, delete) and presses through to the editor.
//
// Props are accessors (functions) rather than plain values, on purpose: a card
// is rendered by `List`, whose row functions run once per recycled cell, so every
// piece of text and state is read inside JSX and follows the row's item.
import { Image, Text, View } from "nsh";
import type { Accessor } from "nsh";
import { ContextMenu } from "nsh/base";
import type { MenuButtonItem } from "nsh/base";
import CheckIcon from "../../assets/icons/check.svg";
import PinIcon from "../../assets/icons/pin.svg";
import { NOTE_COLORS } from "../types";
import type { NoteColor } from "../types";
import { COLOR_LABELS, tintClass } from "./colors";

export interface NoteCardProps {
  /** One line of the note's title. */
  title: Accessor<string>;
  /** Up to three lines of body text; empty hides the preview. */
  preview: Accessor<string>;
  /** The relative date, e.g. "Edited 2m ago". */
  dateLabel: Accessor<string>;
  /** The note's tint, `null` for the default card colour. */
  color: Accessor<NoteColor | null>;
  pinned: Accessor<boolean>;
  /** Select mode is on: a press toggles the card instead of opening it. */
  selecting?: Accessor<boolean>;
  /** The card is part of the current selection. */
  selected?: Accessor<boolean>;
  onPress: () => void;
  /** Runs for both "Pin" and "Unpin". */
  onPin: () => void;
  onDelete: () => void;
  /** Runs with `null` for "Default". */
  onColor: (color: NoteColor | null) => void;
  /** Enters select mode with this note chosen; the menu item hides without it. */
  onSelectMode?: () => void;
  testID?: string;
}

/** The system context menu's data, built when the menu opens. */
function menuItems(pinned: boolean, color: NoteColor | null, canSelect: boolean): MenuButtonItem[] {
  const select: MenuButtonItem[] = canSelect
    ? [{ id: "select", label: "Select", icon: "checkmark.circle" }]
    : [];
  return [
    {
      id: pinned ? "unpin" : "pin",
      label: pinned ? "Unpin" : "Pin",
      icon: pinned ? "pin.slash" : "pin",
    },
    {
      id: "color",
      label: "Colour",
      icon: "paintpalette",
      singleSelection: true,
      items: [
        {
          id: "color-default",
          label: "Default",
          checked: color === null,
        },
        ...NOTE_COLORS.map((name) => ({
          id: `color-${name}`,
          label: COLOR_LABELS[name],
          checked: color === name,
        })),
      ],
    },
    ...select,
    {
      id: "delete",
      label: "Delete",
      icon: "trash",
      destructive: true,
    },
  ];
}

/** One spoken label for the whole card: title, preview, date, pin and selection. */
function cardLabel(
  title: string,
  preview: string,
  date: string,
  pinned: boolean,
  selected: boolean,
): string {
  const parts = [title, preview, date].filter((part) => part.length > 0);
  if (pinned) parts.push("Pinned");
  if (selected) parts.push("selected");
  return parts.join(", ");
}

export function NoteCard(props: NoteCardProps) {
  const handleSelect = (event: { id: string }) => {
    if (event.id === "pin" || event.id === "unpin") {
      props.onPin();
    } else if (event.id === "select") {
      props.onSelectMode?.();
    } else if (event.id === "delete") {
      props.onDelete();
    } else if (event.id === "color-default") {
      props.onColor(null);
    } else if (event.id.startsWith("color-")) {
      props.onColor(event.id.slice("color-".length) as NoteColor);
    }
  };

  return (
    <ContextMenu
      items={menuItems(props.pinned(), props.color(), props.onSelectMode !== undefined)}
      onSelect={handleSelect}
      disabled={props.selecting?.() ?? false}
      trigger={
        <View
          testID={props.testID}
          onPress={props.onPress}
          role="button"
          accessible
          accessibilityLabel={cardLabel(
            props.title(),
            props.preview(),
            props.dateLabel(),
            props.pinned(),
            props.selected?.() ?? false,
          )}
          accessibilityHint={props.selecting?.() ? "Toggles selection" : "Opens this note"}
          accessibilityState={{ selected: props.selected?.() ?? false }}
          class={`relative gap-2 rounded-(--radius) border p-4 active:opacity-75 ${tintClass(props.color())}`}
          classList={{
            "border-2 border-ember": props.selected?.() ?? false,
            "border-hairline": !(props.selected?.() ?? false),
          }}
        >
          <If when={props.selecting?.() ?? false}>
            <View
              class="absolute top-3 right-3 size-6 items-center justify-center rounded-full"
              classList={{
                "bg-ember": props.selected?.() ?? false,
                "border-2 border-hairline": !(props.selected?.() ?? false),
              }}
              accessibilityElementsHidden
            >
              <If when={props.selected?.() ?? false}>
                <Image
                  src={CheckIcon}
                  class="size-4 tint-ember-ink"
                  accessibilityElementsHidden
                />
              </If>
            </View>
          </If>
          <Text
            class="line-clamp-1 text-[17px] leading-[22px] font-semibold text-ink"
            classList={{ "pr-7": props.selecting?.() ?? false }}
          >
            {props.title()}
          </Text>
          {/* Three preview lines are always reserved, so every card in the grid
              is the same height whatever its note holds. */}
          <View class="h-[63px] overflow-hidden">
            <Text class="line-clamp-3 text-[15px] leading-[21px] text-ink-muted">
              {props.preview()}
            </Text>
          </View>
          <View class="flex-row items-center justify-between pt-1">
            <Text class="text-[13px] leading-[18px] font-medium text-ink-muted">
              {props.dateLabel()}
            </Text>
            <If when={props.pinned()}>
              <Image src={PinIcon} class="size-3.5 tint-ember" accessibilityElementsHidden />
            </If>
          </View>
        </View>
      }
    />
  );
}
