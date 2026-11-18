// file: examples/2.1/server-vs-client.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function CartLine({ name, qty }: { name: string; qty: number }) {
  return (
    <li>
      {name} x {qty}
    </li>
  );
}

const html = renderToString(<CartLine name="Mug" qty={2} />);
console.log("server:", html);

const container = document.createElement("ul");
const root = createRoot(container);
await act(() => root.render(<CartLine name="Mug" qty={2} />));
console.log("client:", container.innerHTML);
console.log("text nodes in <li>:", container.querySelector("li")?.childNodes.length);

await act(() => root.unmount());
await GlobalRegistrator.unregister();
