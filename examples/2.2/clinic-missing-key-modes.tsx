// file: examples/2.2/clinic-missing-key-modes.tsx
// The missing-key list again, rendered without `act` (the production build of React
// does not export it), so the same file runs in development and production.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();

type Line = { productId: string; name: string };

// Broken: the <li> elements in the array have no key.
function CartPreview({ lines }: { lines: readonly Line[] }) {
  return <ul>{lines.map((line) => <li>{line.name}</li>)}</ul>;
}

const lines = [
  { productId: "p-mug", name: "Mug" },
  { productId: "p-tea", name: "Tea" },
];
const tick = () => new Promise((resolve) => setTimeout(resolve, 50));
const container = document.createElement("div");
const root = createRoot(container);
root.render(<CartPreview lines={lines} />);
await tick(); // let React render and commit
console.log(`${process.env["NODE_ENV"] ?? "development"}: ${container.innerHTML}`);
root.unmount();
await tick();
await GlobalRegistrator.unregister();
