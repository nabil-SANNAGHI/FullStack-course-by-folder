// file: examples/2.3/broken/reducer-missing-case.tsx
type DoorState = Readonly<{ open: boolean; locked: boolean }>;
type DoorAction = { type: "opened" } | { type: "closed" } | { type: "locked" };

export function doorReducer(state: DoorState, action: DoorAction): DoorState {
  switch (action.type) {
    case "opened":
      return state.locked ? state : { ...state, open: true };
    case "closed":
      return { ...state, open: false };
    default: {
      const unhandled: never = action; // "locked" was added to the union, not here
      throw new Error(`unknown action: ${JSON.stringify(unhandled)}`);
    }
  }
}
