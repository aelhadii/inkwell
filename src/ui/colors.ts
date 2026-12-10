// Colour helpers for the Inkwell UI kit. Everything here maps the data layer's
// NoteColor onto the theme tokens declared in theme.json, so components never
// hard-code a colour.
import type { NoteColor } from "../types";

/** Human-readable names for the five note tints. */
export const COLOR_LABELS: Record<NoteColor, string> = {
  sand: "Sand",
  sage: "Sage",
  sky: "Sky",
  rose: "Rose",
  lilac: "Lilac",
};

const TINTS: Record<NoteColor, string> = {
  sand: "bg-tint-sand",
  sage: "bg-tint-sage",
  sky: "bg-tint-sky",
  rose: "bg-tint-rose",
  lilac: "bg-tint-lilac",
};

/** The background class of a note card: its tint, or `bg-card` for the default. */
export function tintClass(color: NoteColor | null): string {
  return color === null ? "bg-card" : TINTS[color];
}

/** The fill class of a colour swatch: the same tints, `bg-card` for Default. */
export function dotClass(color: NoteColor | null): string {
  return color === null ? "bg-card" : TINTS[color];
}
