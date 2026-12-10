// Haptics have no availability check in nsh 0.9, and headless tests have none:
// each call is guarded here so screens can name the feedback they want without
// repeating the same try/catch.
import { Haptics } from "nsh/mobile";

function attempt(feedback: () => void): void {
  try {
    feedback();
  } catch {
    // No haptics on this platform.
  }
}

/** A light tap when a new note is created. */
export function noteCreated(): void {
  attempt(() => Haptics.impact("light"));
}

/** A select click for small state changes such as pinning. */
export function selection(): void {
  attempt(() => Haptics.selection());
}

/** A success chime when the editor is closed with Done. */
export function noteSaved(): void {
  attempt(() => Haptics.notification("success"));
}

/** A warning buzz when a note is deleted. */
export function noteDeleted(): void {
  attempt(() => Haptics.notification("warning"));
}
