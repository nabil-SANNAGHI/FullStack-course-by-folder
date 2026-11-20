// file: examples/2.4/imperative-handle.tsx
import { cleanup } from "./dom.ts";
import { act, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createRoot } from "react-dom/client";

export type StepperHandle = { focus: () => void; reset: () => void };
type Props = { initial: number; ref?: Ref<StepperHandle> };

// Exposes two methods, not its <input>: the parent cannot restyle or remove the node.
function QuantityStepper({ initial, ref }: Props) {
  const [quantity, setQuantity] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    reset: () => setQuantity(initial),
  }), [initial]);
  return (
    <>
      <input ref={inputRef} aria-label="Quantity" readOnly value={quantity} />
      <button onClick={() => setQuantity(quantity + 1)}>+</button>
    </>
  );
}

function CartLine() {
  const stepper = useRef<StepperHandle>(null);
  function edit() {
    console.log(`handle keys: ${Object.keys(stepper.current ?? {}).join(", ")}`);
    stepper.current?.focus();
  }
  return (
    <>
      <QuantityStepper ref={stepper} initial={1} />
      <button onClick={edit}>Edit</button>
      <button onClick={() => stepper.current?.reset()}>Reset</button>
    </>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<CartLine />)); // no <StrictMode>
const [plus, edit, reset] = container.querySelectorAll("button");
const input = container.querySelector("input");
await act(() => plus?.click());
await act(() => plus?.click());
console.log(`after +, +: quantity ${input?.value}`);
await act(() => edit?.click());
console.log(`after Edit: input focused ${document.activeElement === input}`);
await act(() => reset?.click());
console.log(`after Reset: quantity ${input?.value}`);
await act(() => root.unmount());
await cleanup();
