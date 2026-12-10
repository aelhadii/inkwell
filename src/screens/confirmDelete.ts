// The delete confirmation shared by the notes list and the editor. Names the
// note in the title, as DESIGN.md asks: Delete “Groceries”? / This can’t be undone.
import { AlertDialog } from "nsh/base";

/** Resolves true only when the user chose Delete. */
export async function confirmDelete(title: string): Promise<boolean> {
  const { action } = await AlertDialog.show({
    title: `Delete “${title}”?`,
    description: "This can’t be undone.",
    actions: [
      { id: "cancel", label: "Cancel", role: "cancel" },
      { id: "delete", label: "Delete", role: "destructive" },
    ],
  });
  return action === "delete";
}
