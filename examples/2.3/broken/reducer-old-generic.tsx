// file: examples/2.3/broken/reducer-old-generic.tsx
import { useReducer } from "react";
import type { Reducer } from "react";

type Count = { n: number };
type CountAction = { type: "incremented" };

function countReducer(state: Count, _action: CountAction): Count {
  return { n: state.n + 1 };
}

export function OldStyle() {
  const [state] = useReducer<Reducer<Count, CountAction>>(countReducer, { n: 0 });
  return <p>{state.n}</p>;
}

export function Inferred() {
  const [state] = useReducer(countReducer, { n: 0 }); // types come from the reducer
  return <p>{state.n}</p>;
}
