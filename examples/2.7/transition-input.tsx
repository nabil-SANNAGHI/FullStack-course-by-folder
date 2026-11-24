// file: examples/2.7/transition-input.tsx
import { cleanup, sleep, type } from "./dom.ts";
import { startTransition, useState } from "react";
import { createRoot } from "react-dom/client";

// No act(): act would render after each keystroke. Here two keystrokes arrive before
// React gets to the transition, as they do on a slow device during a long render.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });

// Broken: the input's own value is set inside a transition.
function BrokenSearch() {
  const [text, setText] = useState("");
  return (
    <>
      <input value={text} onChange={(e) => {
        const next = e.target.value;
        startTransition(() => setText(next));
      }} />
      <p>results for "{text}"</p>
    </>
  );
}

// Fixed: the input's state is urgent; only the results' query is a transition.
function FixedSearch() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  return (
    <>
      <input value={text} onChange={(e) => {
        setText(e.target.value); // urgent: the field shows every keystroke at once
        startTransition(() => setQuery(e.target.value)); // non-urgent: the results
      }} />
      <p>results for "{query}"</p>
    </>
  );
}

// A keystroke adds a character to what the field shows at that moment.
function press(input: HTMLInputElement, key: string) {
  type(input, input.value + key);
  console.log(`  pressed ${key}: field shows "${input.value}"`);
}

for (const Search of [BrokenSearch, FixedSearch]) {
  console.log(Search.name);
  const container = document.createElement("div");
  const root = createRoot(container);
  root.render(<Search />);
  await sleep(50);
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  press(input, "l");
  press(input, "i");
  await sleep(50); // React renders the transition
  const results = container.querySelector("p")?.textContent;
  console.log(`  later: field "${input.value}", ${results}`);
  root.unmount();
  await sleep(10);
}
await cleanup();
