// file: examples/2.3/solutions/ex-undoable.ts
// A generic reducer wrapper (generics: Section 1.11.3) that adds undo and redo.
export type History<S> = Readonly<{
  past: readonly S[];
  present: S;
  future: readonly S[];
}>;
export type UndoAction<A> = A | { type: "undo" } | { type: "redo" };

export function initHistory<S>(present: S): History<S> {
  return { past: [], present, future: [] };
}

function isUndo<A>(action: UndoAction<A>): action is { type: "undo" } {
  return (action as { type: string }).type === "undo";
}
function isRedo<A>(action: UndoAction<A>): action is { type: "redo" } {
  return (action as { type: string }).type === "redo";
}

export function undoable<S, A extends { type: string }>(
  reducer: (state: S, action: A) => S,
): (history: History<S>, action: UndoAction<A>) => History<S> {
  return (history, action) => {
    const { past, present, future } = history;
    if (isUndo(action)) {
      const previous = past.at(-1);
      if (previous === undefined) return history; // nothing to undo
      return { past: past.slice(0, -1), present: previous, future: [present, ...future] };
    }
    if (isRedo(action)) {
      const [next, ...rest] = future;
      if (next === undefined) return history; // nothing to redo
      return { past: [...past, present], present: next, future: rest };
    }
    const updated = reducer(present, action);
    if (updated === present) return history; // the inner reducer rejected it
    return { past: [...past, present], present: updated, future: [] };
  };
}
