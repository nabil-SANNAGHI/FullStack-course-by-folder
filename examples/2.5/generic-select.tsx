// file: examples/2.5/generic-select.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

// A factory: every part it returns shares one T and one private context.
export function createSelect<T>() {
  type State = { value: T; select: (value: T) => void };
  const SelectContext = createContext<State | null>(null);

  function Select({ value, select, children }: State & { children: ReactNode }) {
    return <SelectContext value={{ value, select }}><nav>{children}</nav></SelectContext>;
  }

  function Option({ value, children }: { value: T; children: ReactNode }) {
    const state = use(SelectContext);
    if (state === null) throw new Error("<Option> must be used inside <Select>");
    const onClick = () => state.select(value);
    return <button disabled={state.value === value} onClick={onClick}>{children}</button>;
  }

  return { Select, Option };
}

type Status = "pending" | "paid" | "shipped";
// Call the factory once, at module level, never inside a component (Section 2.2.3).
export const StatusSelect = createSelect<Status>();

function Demo() {
  const [status, setStatus] = useState<Status>("pending");
  return (
    <StatusSelect.Select value={status} select={setStatus}>
      <StatusSelect.Option value="pending">Pending</StatusSelect.Option>
      <StatusSelect.Option value="shipped">Shipped</StatusSelect.Option>
    </StatusSelect.Select>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<Demo />)); // no <StrictMode>
await act(() => container.querySelectorAll("button")[1]?.click());
console.log("selected:", container.querySelector("button:disabled")?.textContent);
await act(() => root.unmount());
await cleanup();
