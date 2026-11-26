// file: examples/2.11/clinic-disabled-submit.tsx
// "Place order" stays unavailable until a delivery date is picked. Two ways to say so.
import { cleanup } from "./dom.ts";
import { act, useId, useState } from "react";
import { createRoot } from "react-dom/client";
import { describe, getByRole } from "./a11y.ts";

function Checkout({ variant }: { variant: "disabled" | "aria-disabled" }) {
  const [date] = useState(""); // the date picker is left out: nothing picked yet
  const [placed, setPlaced] = useState(0);
  const reasonId = useId();
  const ready = date !== "";
  const onClick = () => ready && setPlaced(placed + 1); // the handler re-checks
  return (
    <form aria-label="Checkout" onSubmit={(e) => e.preventDefault()}>
      {variant === "disabled" ? (
        <button type="submit" disabled={!ready} onClick={onClick}>Place order</button>
      ) : (
        <>
          <button
            type="submit"
            aria-disabled={!ready}
            aria-describedby={ready ? undefined : reasonId}
            onClick={onClick}
          >
            Place order
          </button>
          {!ready && <p id={reasonId}>Pick a delivery date first.</p>}
        </>
      )}
      <output>{`orders placed: ${placed}`}</output>
    </form>
  );
}

for (const variant of ["disabled", "aria-disabled"] as const) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<Checkout variant={variant} />));
  const button = getByRole(container, "button") as HTMLButtonElement;
  button.focus();
  const focused = document.activeElement === button;
  await act(() => button.click());
  console.log(`${variant}: ${describe(button)}`);
  const placed = container.querySelector("output")?.textContent;
  console.log(`  focusable: ${focused}; ${placed}`);
  await act(() => root.unmount());
  container.remove();
}
await cleanup();
