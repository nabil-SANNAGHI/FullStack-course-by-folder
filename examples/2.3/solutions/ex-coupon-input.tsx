// file: examples/2.3/solutions/ex-coupon-input.tsx
import { cleanup, type } from "../dom.ts";
import { act, useState } from "react";
import type { ChangeEvent } from "react";
import { createRoot } from "react-dom/client";

// Controlled: state is the single source of truth; React writes it back to the DOM.
function CouponField() {
  const [code, setCode] = useState("");
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setCode(e.target.value.toUpperCase().replace(/\s/g, ""));
  }
  return (
    <>
      <input aria-label="Coupon code" value={code} onChange={handleChange} />
      <p>{code}</p>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<CouponField />)); // no <StrictMode>
const input = container.querySelector("input");
if (input === null) throw new Error("no input rendered");

// Type one character at a time, as a user would: each keystroke appends to the
// value React last committed.
for (const char of " save 10 ") {
  await act(() => type(input, input.value + char));
}
console.log(`input: ${JSON.stringify(input.value)}`);
console.log(`echo:  ${JSON.stringify(container.querySelector("p")?.textContent)}`);
await act(() => root.unmount());
await cleanup();
