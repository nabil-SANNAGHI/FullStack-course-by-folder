// file: examples/2.9/quiz/q1-readers.tsx
import { cleanup } from "../dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";

type OrderUi = { count: number; note: string };
const useOrderUi = create<OrderUi>()(() => ({ count: 0, note: "" }));

const renders = { count: 0, note: 0, whole: 0 }; // demo only
function CountReader() {
  renders.count += 1;
  return <span>{useOrderUi((s) => s.count)}</span>;
}
function NoteReader() {
  renders.note += 1;
  return <span>{useOrderUi((s) => s.note)}</span>;
}
function WholeReader() {
  renders.whole += 1;
  const { count } = useOrderUi(); // no selector
  return <span>{count}</span>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() =>
  root.render(
    <>
      <CountReader />
      <NoteReader />
      <WholeReader />
    </>,
  ),
); // no <StrictMode>
await act(() => useOrderUi.setState({ note: "gift" }));
await act(() => useOrderUi.setState({ count: 0 })); // the same count as before
console.log(JSON.stringify(renders));
await act(() => root.unmount());
await cleanup();
