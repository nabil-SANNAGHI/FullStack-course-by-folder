// file: examples/2.2/keys-index-bug.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Line = { productId: string; name: string };

// Broken: the key is the position in the array, not the product.
function CartPreview({ lines }: { lines: readonly Line[] }) {
  return (
    <ul>
      {lines.map((line, index) => (
        <li key={index}>
          {line.name} <input aria-label={`Note for ${line.name}`} />
        </li>
      ))}
    </ul>
  );
}

function show(container: HTMLElement, label: string): void {
  const rows = [...container.querySelectorAll("li")].map((li) => {
    const note = li.querySelector("input")?.value;
    return `${li.textContent?.trim()}=${JSON.stringify(note)}`;
  });
  console.log(`${label}: ${rows.join(", ")}`);
}

const mug = { productId: "p-mug", name: "Mug" };
const tea = { productId: "p-tea", name: "Tea" };
const lamp = { productId: "p-lamp", name: "Lamp" };

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<CartPreview lines={[mug, tea]} />));
const firstLi = container.querySelector("li");
const mugInput = container.querySelector("input");
if (mugInput === null) throw new Error("no input rendered");
mugInput.value = "gift wrap"; // the packer types a note on the Mug line
show(container, "before");

await act(() => root.render(<CartPreview lines={[lamp, mug, tea]} />));
show(container, "after ");
const nowFirst = container.querySelector("li");
console.log(`first <li> is the old Mug node: ${nowFirst === firstLi}`);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
