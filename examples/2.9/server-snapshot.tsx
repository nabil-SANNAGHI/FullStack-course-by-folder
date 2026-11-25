// file: examples/2.9/server-snapshot.tsx
// Server rendering needs no DOM, so this example does not import dom.ts.
import { useSyncExternalStore } from "react";
import { renderToString } from "react-dom/server";
import { createExternalStore } from "./external-store.ts";

const cart = createExternalStore({ count: 3 });
const getCount = () => cart.getState().count;
const getServerCount = () => 0; // what the server knows: an empty cart

function ClientOnlyBadge() {
  return <span>{useSyncExternalStore(cart.subscribe, getCount)} items</span>;
}
function Badge() {
  const count = useSyncExternalStore(cart.subscribe, getCount, getServerCount);
  return <span>{count} items</span>;
}

const variants = [["without", ClientOnlyBadge], ["with", Badge]] as const;
for (const [title, Component] of variants) {
  try {
    console.log(`${title}: ${renderToString(<Component />)}`);
  } catch (error) {
    console.log(`${title}: thrown: ${error instanceof Error ? error.message : error}`);
  }
}
