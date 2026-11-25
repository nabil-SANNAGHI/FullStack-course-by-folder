// file: examples/2.9/solutions/ex-notes-store.ts
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

export type Note = { id: number; text: string };
type SavedNotes = { notes: Note[] };
export type NotesState = SavedNotes & {
  draft: string; // typing in progress: not worth saving
  add: (text: string) => void;
};

// Saved data is input from outside the program: check every field before use.
function isSavedNotes(value: unknown): value is SavedNotes {
  if (typeof value !== "object" || value === null || !("notes" in value)) return false;
  if (!Array.isArray(value.notes)) return false;
  const notes: unknown[] = value.notes;
  return notes.every(
    (n) =>
      typeof n === "object" && n !== null &&
      "id" in n && Number.isSafeInteger(n.id) &&
      "text" in n && typeof n.text === "string",
  );
}

export const notesKey = "acme:notes";

export function createNotesStore(getStorage: () => StateStorage) {
  return createStore<NotesState>()(
    persist(
      (set) => ({
        notes: [],
        draft: "",
        add: (text) =>
          set((s) => ({ notes: [...s.notes, { id: s.notes.length + 1, text }] })),
      }),
      {
        name: notesKey,
        storage: createJSONStorage(getStorage),
        partialize: (s): SavedNotes => ({ notes: s.notes }), // not draft, not add
        merge: (persisted, current) =>
          isSavedNotes(persisted) ? { ...current, notes: persisted.notes } : current,
      },
    ),
  );
}
