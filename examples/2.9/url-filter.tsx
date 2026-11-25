// file: examples/2.9/url-filter.tsx
import { cleanup, type } from "./dom.ts";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

const statuses = ["all", "open", "shipped"] as const;
type Status = (typeof statuses)[number];
type Filter = { status: Status; q: string };

// The URL is user input: every value is a string or null, so validate and default it.
function isStatus(value: string | null): value is Status {
  return statuses.some((status) => status === value);
}
function readFilter(search: string): Filter {
  const params = new URLSearchParams(search);
  const status = params.get("status");
  return { status: isStatus(status) ? status : "all", q: params.get("q") ?? "" };
}
function writeFilter(filter: Filter, mode: "replace" | "push") {
  const params = new URLSearchParams();
  if (filter.status !== "all") params.set("status", filter.status);
  if (filter.q !== "") params.set("q", filter.q);
  const url = `${location.pathname}?${params.toString()}`;
  if (mode === "push") history.pushState(null, "", url); // a new history entry
  else history.replaceState(null, "", url); // rewrites the current entry
}

function OrderFilter({ mode = "replace" }: { mode?: "replace" | "push" }) {
  const [filter, setFilter] = useState(() => readFilter(location.search));
  function changeStatus(value: string) {
    change({ ...filter, status: isStatus(value) ? value : "all" });
  }
  function change(next: Filter) {
    writeFilter(next, mode); // the address bar, for reload, sharing and Back
    setFilter(next); // the screen
  }
  return (
    <>
      <select value={filter.status} onChange={(e) => changeStatus(e.target.value)}>
        {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <input
        value={filter.q}
        onChange={(e) => change({ ...filter, q: e.target.value })}
      />
      <p>showing status={filter.status} q={filter.q}</p>
    </>
  );
}

let root: Root;
const container = document.body.appendChild(document.createElement("div"));
async function mount(mode: "replace" | "push" = "replace") {
  root = createRoot(container);
  await act(() => root.render(<OrderFilter mode={mode} />));
}
function report(label: string) {
  const screen = container.querySelector("p")?.textContent;
  console.log(`${label.padEnd(16)} ${location.search.padEnd(22)} ${screen}`);
}
function input(): HTMLInputElement {
  const element = container.querySelector("input");
  if (element === null) throw new Error("not rendered");
  return element;
}

history.replaceState(null, "", "/orders?status=open"); // the link a clerk opened
await mount();
report("opened");
await act(() => type(input(), "ada"));
report("typed ada");
await act(() => root.unmount());
await mount(); // a reload: a new root at the same URL
report("reloaded");
console.log(`history.length after replaceState: ${history.length}`);

// (a) pushState per keystroke
await act(() => root.unmount());
history.replaceState(null, "", "/orders");
await mount("push");
for (const text of ["l", "la", "lam", "lamp"]) await act(() => type(input(), text));
report("(a) typed lamp");
console.log(`history.length after pushState: ${history.length}`);

// (b) Back: the URL changes, the screen does not
const popped = new Promise((resolve) => {
  addEventListener("popstate", resolve, { once: true });
});
await act(async () => {
  history.back();
  await popped;
});
report("(b) Back");

// (c) a hand-edited link
await act(() => root.unmount());
history.replaceState(null, "", "/orders?status=hacked&q=ada");
await mount();
report("(c) bad status");
await act(() => root.unmount());
await cleanup();
