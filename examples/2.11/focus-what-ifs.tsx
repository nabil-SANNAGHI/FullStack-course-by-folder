// file: examples/2.11/focus-what-ifs.tsx
import { cleanup } from "./dom.ts";
import { act, useState, type FormEvent, type KeyboardEvent } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { describeField, getByRole, nameOf, queryAllByRole } from "./a11y.ts";

// (b) A positive tabIndex. happy-dom cannot press Tab, so we print the DOM order only.
function PositiveTabIndex() {
  return (
    <form aria-label="Checkout">
      <input aria-label="Customer" />
      <input aria-label="E-mail" />
      <button type="submit" tabIndex={1}>Place order</button>
    </form>
  );
}

// (c) Arrow keys change the selection, but nothing calls focus().
function SelectOnlyTabs() {
  const [selected, setSelected] = useState(0);
  const names = ["All", "Open", "Shipped"];
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") setSelected((selected + 1) % names.length);
  }
  return (
    <div role="tablist" aria-label="Order status" onKeyDown={onKeyDown}>
      {names.map((name, i) => (
        <button key={name} type="button" role="tab" aria-selected={i === selected}
          tabIndex={i === selected ? 0 : -1}>{name}</button>
      ))}
    </div>
  );
}

// (d) After a failed submit, focus the first invalid field.
function Checkout() {
  const [invalid, setInvalid] = useState<string[]>([]);
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const empty = [...form.querySelectorAll("input")].filter((i) => i.value === "");
    flushSync(() => setInvalid(empty.map((input) => input.name)));
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }
  return (
    <form aria-label="Checkout" noValidate onSubmit={onSubmit}>
      {["Customer", "E-mail"].map((name) => (
        <input key={name} name={name} aria-label={name}
          aria-invalid={invalid.includes(name) ? true : undefined} />
      ))}
      <button type="submit">Place order</button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const focused = () => describeField(document.activeElement!);

await act(() => root.render(<PositiveTabIndex />));
console.log("(b) DOM order with tabIndex:");
for (const el of container.querySelectorAll<HTMLElement>("input, button")) {
  console.log(`  ${nameOf(el)} tabIndex=${el.tabIndex}`);
}

await act(() => root.render(<SelectOnlyTabs />));
const first = getByRole(container, "tab", { name: "All" }) as HTMLElement;
first.focus();
await act(async () => {
  first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
});
const selected = queryAllByRole(container, "tab")
  .find((tab) => tab.getAttribute("aria-selected") === "true");
console.log(`(c) selected "${selected && nameOf(selected)}", focus on ${focused()}`);
const stops = queryAllByRole(container, "tab")
  .filter((tab) => (tab as HTMLElement).tabIndex === 0);
console.log(`    tabIndex 0 on "${nameOf(stops[0]!)}", focused tab has tabIndex ` +
  `${(document.activeElement as HTMLElement).tabIndex}`);

await act(() => root.render(<Checkout />));
const customer = getByRole(container, "textbox", { name: "Customer" });
(customer as HTMLInputElement).value = "Ada";
const submit = getByRole(container, "button", { name: "Place order" }) as HTMLElement;
submit.focus();
await act(async () => submit.click());
console.log(`(d) after a failed submit, focus on ${focused()}`);

await act(() => root.unmount());
await cleanup();
