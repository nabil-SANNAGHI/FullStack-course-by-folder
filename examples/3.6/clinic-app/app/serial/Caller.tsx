// file: examples/3.6/clinic-app/app/serial/Caller.tsx
"use client";

import { useState } from "react";
import { badClass, badFunction, okValue } from "./actions";

const calls = { okValue, badFunction, badClass } as const;

export function Caller() {
  const [text, setText] = useState("idle");
  async function call(name: keyof typeof calls): Promise<void> {
    try {
      const value = await calls[name]();
      const show = (_key: string, v: unknown) => (v instanceof Set ? [...v] : v);
      setText(`${name}: got ${JSON.stringify(value, show)}`);
    } catch (error) {
      setText(`${name}: threw ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return (
    <div>
      {(Object.keys(calls) as (keyof typeof calls)[]).map((name) => (
        <button key={name} id={name} onClick={() => call(name)}>
          {name}
        </button>
      ))}
      <p id="result">{text}</p>
    </div>
  );
}
