// file: examples/2.2/keys-stable.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Line = { productId: string; name: string; priceMinor: number };

// Fixed: the key comes from the data, so it names the product, not the slot.
function CartPreview({ lines }: { lines: readonly Line[] }) {
  return (
    <ul>
      {lines.map((line) => (
        <li key={line.productId} data-id={line.productId}>
          {line.name} <input aria-label={`Note for ${line.name}`} />
        </li>
      ))}
    </ul>
  );
}

const container = document.createElement("div");
const nodes = new Map<string, Element>(); // productId -> first <li> seen

function show(label: string): void {
  const rows = [...container.querySelectorAll("li")].map((li) => {
    const id = li.getAttribute("data-id") ?? "";
    if (!nodes.has(id)) nodes.set(id, li);
    const note = JSON.stringify(li.querySelector("input")?.value);
    const replaced = nodes.get(id) === li ? "" : " (new node)";
    return `${li.textContent?.trim()}=${note}${replaced}`;
  });
  console.log(`${label}: ${rows.join(", ")}`);
}

const mug = { productId: "p-mug", name: "Mug", priceMinor: 1200 };
const tea = { productId: "p-tea", name: "Tea", priceMinor: 650 };
const lamp = { productId: "p-lamp", name: "Lamp", priceMinor: 4500 };

const root = createRoot(container);
await act(() => root.render(<CartPreview lines={[mug, tea]} />));
const mugInput = container.querySelector("input");
if (mugInput === null) throw new Error("no input rendered");
mugInput.value = "gift wrap"; // the packer types a note on the Mug line
show("before    ");

const withLamp = [lamp, mug, tea];
await act(() => root.render(<CartPreview lines={withLamp} />));
show("insert top");

const byPrice = withLamp.toSorted((a, b) => a.priceMinor - b.priceMinor);
await act(() => root.render(<CartPreview lines={byPrice} />));
show("by price  ");
await act(() => root.unmount());
await GlobalRegistrator.unregister();
