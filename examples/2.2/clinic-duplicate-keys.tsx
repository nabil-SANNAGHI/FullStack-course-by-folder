// file: examples/2.2/clinic-duplicate-keys.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// The same product can be in the cart twice, in two sizes.
type Line = { productId: string; size: string };
type KeyOf = (line: Line) => string;

function CartPreview({ lines, keyOf }: { lines: readonly Line[]; keyOf: KeyOf }) {
  return (
    <ul>
      {lines.map((line) => (
        <li key={keyOf(line)}>{`${line.productId} ${line.size}`}</li>
      ))}
    </ul>
  );
}

const teeS = { productId: "tee", size: "S" };
const teeM = { productId: "tee", size: "M" };
const cap = { productId: "cap", size: "one" };
const carts = [[teeS, teeM], [cap, teeS, teeM], [teeM]];

async function run(label: string, keyOf: KeyOf): Promise<void> {
  const container = document.createElement("div");
  const root = createRoot(container);
  for (const lines of carts) {
    await act(() => root.render(<CartPreview lines={lines} keyOf={keyOf} />));
    const rows = [...container.querySelectorAll("li")].map((li) => li.textContent);
    console.log(`${label} cart of ${lines.length} -> ${JSON.stringify(rows)}`);
  }
  await act(() => root.unmount());
}

await run("broken:", (line) => line.productId); // "tee" twice
await run("fixed: ", (line) => `${line.productId}:${line.size}`); // composite key
await GlobalRegistrator.unregister();
