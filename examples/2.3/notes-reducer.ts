// file: examples/2.3/notes-reducer.ts
// Packing notes on an order: a pure reducer. No React import, so it runs anywhere.
export type Note = Readonly<{ id: number; text: string; done: boolean }>;
export type NotesState = Readonly<{ notes: readonly Note[]; nextId: number }>;

export type NotesAction =
  | { type: "added"; text: string }
  | { type: "toggled"; id: number }
  | { type: "removed"; id: number };

export const MAX_NOTE_LENGTH = 200;

// The `init` function for useReducer's third argument: builds the first state.
export function createNotes(texts: readonly string[]): NotesState {
  return {
    notes: texts.map((text, i) => ({ id: i + 1, text, done: false })),
    nextId: texts.length + 1,
  };
}

export function notesReducer(state: NotesState, action: NotesAction): NotesState {
  switch (action.type) {
    case "added": {
      const text = action.text.trim();
      if (text === "" || text.length > MAX_NOTE_LENGTH) return state; // rule broken
      const note: Note = { id: state.nextId, text, done: false };
      return { notes: [...state.notes, note], nextId: state.nextId + 1 };
    }
    case "toggled":
      return {
        ...state,
        notes: state.notes.map((n) => (n.id === action.id ? { ...n, done: !n.done } : n)),
      };
    case "removed":
      return { ...state, notes: state.notes.filter((n) => n.id !== action.id) };
    default: {
      const unhandled: never = action; // a missing case above is a compile error here
      throw new Error(`unknown action: ${JSON.stringify(unhandled)}`);
    }
  }
}
