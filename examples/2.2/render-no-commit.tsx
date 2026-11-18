// file: examples/2.2/render-no-commit.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let renders = 0;

function ShippingBadge({ carrier }: { carrier: string }) {
  renders += 1; // demo only: counts calls, like the log in Section 2.1.5
  return <span className="badge">Ships with {carrier}</span>;
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<ShippingBadge carrier="DHL" />));

const mutations: string[] = [];
const observer = new MutationObserver((records) => {
  for (const record of records) mutations.push(record.type);
});
observer.observe(container, {
  subtree: true,
  childList: true,
  attributes: true,
  characterData: true,
});

async function update(carrier: string): Promise<void> {
  const before = renders;
  await act(() => root.render(<ShippingBadge carrier={carrier} />));
  const kinds = mutations.splice(0).join(", "); // read and clear
  console.log(
    `carrier=${carrier}: renders +${renders - before}, ` +
      `DOM mutations: ${kinds === "" ? "none" : kinds}`,
  );
}

await update("DHL"); // same output as the first render
await update("DHL");
await update("UPS"); // the text changes

observer.disconnect();
await act(() => root.unmount());
await GlobalRegistrator.unregister();
