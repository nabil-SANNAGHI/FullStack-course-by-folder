// file: examples/2.3/batching.tsx
import { cleanup } from "./dom.ts";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const fakeSave = (qty: number) => sleep(10).then(() => qty); // stands in for a request

let renders = 0; // demo only: counts renders
function CartLine() {
  const [qty, setQty] = useState(1);
  const [status, setStatus] = useState("idle");
  renders += 1;
  console.log(`render #${renders}: qty = ${qty}, status = ${status}`); // demo only
  function handleAddTwo() {
    setQty((q) => q + 1);
    setQty((q) => q + 1);
    setStatus("changed");
  }
  async function handleSave() {
    setStatus("saving");
    setQty((q) => q + 1);
    await fakeSave(qty + 1);
    setStatus("saved");
    setQty((q) => q * 10);
    console.log(`after await the handler reads qty = ${qty}`);
  }
  return (
    <>
      <button onClick={handleAddTwo}>Add 2</button>
      <button onClick={handleSave}>Add 1 and save</button>
    </>
  );
}

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<CartLine />)); // no <StrictMode>: one render each
const [addTwo, save] = container.querySelectorAll("button");
if (addTwo === undefined || save === undefined) throw new Error("buttons missing");

console.log("click Add 2 (three updates):");
await act(() => addTwo.click());
console.log("click Add 1 and save (two updates, await, two updates):");
await act(async () => {
  save.click();
  await sleep(30); // let the fake save finish inside act
});
await act(() => root.unmount());
await cleanup();
