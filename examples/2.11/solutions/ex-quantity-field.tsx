// file: examples/2.11/solutions/ex-quantity-field.tsx
import { cleanup, type } from "../dom.ts";
import { act, useId, useState } from "react";
import { createRoot } from "react-dom/client";
import { describeField, getByRole } from "../a11y.ts";

function QuantityField() {
  const [value, setValue] = useState("1");
  const id = useId(); // one call; related ids are suffixes of it
  const quantity = Number(value);
  const invalid = !Number.isInteger(quantity) || quantity < 1 || quantity > 99;
  // The hint always describes the field; the error joins it only while shown.
  const describedBy = invalid ? `${id}-hint ${id}-error` : `${id}-hint`;
  return (
    <div>
      <label htmlFor={`${id}-input`}>Quantity</label>
      <input
        id={`${id}-input`}
        inputMode="numeric"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      <p id={`${id}-hint`}>Up to 99 per order.</p>
      {invalid && <p id={`${id}-error`}>Enter 1 to 99.</p>}
    </div>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<QuantityField />));
const input = getByRole(container, "textbox", { name: "Quantity" }) as HTMLInputElement;
console.log(describeField(input));
await act(() => type(input, "0"));
console.log(describeField(input));
await act(() => root.unmount());
await cleanup();
