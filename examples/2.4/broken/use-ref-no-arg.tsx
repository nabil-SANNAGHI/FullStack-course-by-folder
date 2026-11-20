// file: examples/2.4/broken/use-ref-no-arg.tsx
import { useRef } from "react";

export function QuantityField() {
  const inputRef = useRef<HTMLInputElement>(); // @types/react 19: an argument is required
  return <input ref={inputRef} />;
}
