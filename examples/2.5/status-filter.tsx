// file: examples/2.5/status-filter.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Status = "pending" | "paid" | "shipped";
type Order = { id: string; status: Status };
const orders: Order[] = [
  { id: "A-1", status: "paid" },
  { id: "A-2", status: "pending" },
  { id: "A-3", status: "paid" },
];

type Choice = Status | "all";
type FilterState = { value: Choice; select: (value: Choice) => void };
const FilterContext = createContext<FilterState | null>(null);

// The root receives the selection from its parent and shares it with its options.
function StatusFilter(props: FilterState & { children: ReactNode }) {
  const { value, select, children } = props;
  return <FilterContext value={{ value, select }}><nav>{children}</nav></FilterContext>;
}

function StatusFilterOption({ value, children }: { value: Choice; children: ReactNode }) {
  const filter = use(FilterContext);
  if (filter === null) throw new Error("<StatusFilter.Option> needs <StatusFilter>");
  const selected = filter.value === value;
  return (
    <button disabled={selected} onClick={() => filter.select(value)}>{children}</button>
  );
}
StatusFilter.Option = StatusFilterOption;

function RecentOrders() {
  const [status, setStatus] = useState<Choice>("all");
  const shown = orders.filter((order) => status === "all" || order.status === status);
  return (
    <>
      <StatusFilter value={status} select={setStatus}>
        <StatusFilter.Option value="all">All</StatusFilter.Option>
        <StatusFilter.Option value="paid">Paid</StatusFilter.Option>
        <StatusFilter.Option value="pending">Pending</StatusFilter.Option>
      </StatusFilter>
      <p>{shown.map((order) => order.id).join(", ")}</p>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<RecentOrders />)); // no <StrictMode>
const show = (when: string) => {
  const selected = container.querySelector("button:disabled")?.textContent;
  const shown = container.querySelector("p")?.textContent;
  console.log(`${when} selected=${selected}, shown=${shown}`);
};
show("mount:");
const buttons = [...container.querySelectorAll("button")];
const paid = buttons.find((button) => button.textContent === "Paid");
await act(() => paid?.click());
show("paid: ");
await act(() => root.unmount());
await cleanup();
