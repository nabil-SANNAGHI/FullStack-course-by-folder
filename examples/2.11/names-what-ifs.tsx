// file: examples/2.11/names-what-ifs.tsx
import { cleanup } from "./dom.ts";
import { act, useId, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { describeField } from "./a11y.ts";

// (b) A hard-coded id: fine once, broken when the component renders twice.
function HardCodedEmail({ label }: { label: string }) {
  return (
    <p>
      <label htmlFor="email">{label}</label>
      <input id="email" type="email" />
    </p>
  );
}

function UseIdEmail({ label }: { label: string }) {
  const id = useId();
  return (
    <p>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="email" />
    </p>
  );
}

const variants: Record<string, ReactNode> = {
  "(a) aria-label overrides visible text": (
    <button type="button" aria-label="Submit">Place order</button>
  ),
  "(b) hard-coded id, rendered twice": (
    <>
      <HardCodedEmail label="Billing e-mail" />
      <HardCodedEmail label="Shipping e-mail" />
    </>
  ),
  "(b) useId, rendered twice": (
    <>
      <UseIdEmail label="Billing e-mail" />
      <UseIdEmail label="Shipping e-mail" />
    </>
  ),
  "(c) error on screen, not referenced": (
    <p>
      <label>
        E-mail <input type="email" aria-invalid="true" />
      </label>
      <span className="error">Use the form name@example.com.</span>
    </p>
  ),
};

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
for (const [label, ui] of Object.entries(variants)) {
  await act(() => root.render(<>{ui}</>));
  console.log(label);
  for (const el of container.querySelectorAll("input, button")) {
    const shown = el instanceof HTMLButtonElement ? `"${el.textContent}"` : "";
    const text = shown === "" ? "" : `, visible text ${shown}`;
    console.log(`  ${describeField(el)}${text}`);
  }
  // HTML: `for` picks the FIRST element with that id; `control` follows the spec.
  const inputs = [...container.querySelectorAll("input")];
  for (const label of container.querySelectorAll<HTMLLabelElement>("label[for]")) {
    const index = inputs.findIndex((input) => input === label.control);
    console.log(`  label "${label.textContent}" controls input ${index + 1}`);
  }
}
await act(() => root.unmount());
await cleanup();
