// file: examples/2.2/keys-random.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Line = { productId: string; name: string };

// Broken: a new key on every render, so no child ever matches the last commit.
function CartPreview({ lines }: { lines: readonly Line[] }) {
  return (
    <ul>
      {lines.map((line) => (
        <li key={crypto.randomUUID()}>
          {line.name} <input aria-label={`Note for ${line.name}`} />
        </li>
      ))}
    </ul>
  );
}

const lines = [
  { productId: "p-mug", name: "Mug" },
  { productId: "p-tea", name: "Tea" },
];
const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<CartPreview lines={lines} />));
const before = [...container.querySelectorAll("li")];
const mugInput = container.querySelector("input");
if (mugInput === null) throw new Error("no input rendered");
mugInput.value = "gift wrap";

await act(() => root.render(<CartPreview lines={lines} />)); // same data
const after = [...container.querySelectorAll("li")];
console.log(`same <li> nodes: ${after.map((li, i) => li === before[i]).join(", ")}`);
console.log(`Mug note: ${JSON.stringify(after[0]?.querySelector("input")?.value)}`);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
