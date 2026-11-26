// file: examples/2.11/button-type.tsx
// What-if: a "Show details" button inside a form. HTML's default `type` is "submit".
import { cleanup } from "./dom.ts";
import { act, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { getByRole } from "./a11y.ts";
import { Button } from "./Button.tsx";

// The mistake, as each team writes it: a styled <button> with no type default.
function TeamButton(props: ComponentProps<"button">) {
  return <button {...props} className="btn" />;
}

let submits = 0;
function Checkout({ Details }: { Details: typeof Button | typeof TeamButton }) {
  return (
    <form
      aria-label="Checkout"
      onSubmit={(event) => {
        event.preventDefault();
        submits += 1;
      }}
    >
      <Details>Show details</Details>
      <Button type="submit" variant="primary">Place order</Button>
    </form>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const Details of [TeamButton, Button]) {
  submits = 0;
  await act(() => root.render(<Checkout key={Details.name} Details={Details} />));
  const details = getByRole(container, "button", { name: "Show details" }) as HTMLElement;
  await act(() => details.click());
  console.log(`${Details.name}: type=${details.getAttribute("type")} submits=${submits}`);
}
const place = getByRole(container, "button", { name: "Place order" }) as HTMLElement;
await act(() => place.click());
console.log(`Place order: submits=${submits}`);
await act(() => root.unmount());
await cleanup();
