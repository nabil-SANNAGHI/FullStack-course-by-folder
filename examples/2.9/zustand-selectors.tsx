// file: examples/2.9/zustand-selectors.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

type PrefsState = { count: number; text: string; bump: () => void };
const usePrefs = create<PrefsState>()((set) => ({
  count: 0,
  text: "",
  bump: () => set((s) => ({ count: s.count + 1 })),
}));

const renders = { count: 0, text: 0, whole: 0, shallow: 0 }; // demo only
function CountReader() {
  renders.count += 1;
  return <span>{usePrefs((s) => s.count)}</span>;
}
function TextReader() {
  renders.text += 1;
  return <span>{usePrefs((s) => s.text)}</span>;
}
// (a) No selector: the whole state, so every change re-renders it.
function WholeReader() {
  renders.whole += 1;
  const { count } = usePrefs();
  return <span>{count}</span>;
}
// (c) Several values in one object, kept while shallowly equal.
function ShallowReader() {
  renders.shallow += 1;
  const { count, bump } = usePrefs(useShallow((s) => ({ count: s.count, bump: s.bump })));
  return <button onClick={bump}>{count}</button>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <CountReader />
      <TextReader />
      <WholeReader />
      <ShallowReader />
    </>,
  ),
);
console.log(`mount        ${JSON.stringify(renders)}`);
await act(() => usePrefs.setState({ text: "hello" }));
console.log(`text change  ${JSON.stringify(renders)}`);
await act(() => usePrefs.getState().bump());
console.log(`count change ${JSON.stringify(renders)}`);
await act(() => root.unmount());
await cleanup();
