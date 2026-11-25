// file: examples/2.10/compiler-hello.tsx
import { useState } from "react";

export function Label({ text }: { text: string }) {
  return <b>{text}</b>;
}

export function Counter({ step }: { step: number }) {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + step)}><Label text={`n = ${n}`} /></button>;
}
