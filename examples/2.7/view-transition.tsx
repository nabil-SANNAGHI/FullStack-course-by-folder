// file: examples/2.7/view-transition.tsx
import { cleanup } from "./dom.ts";
import { act, addTransitionType, startTransition, useState, ViewTransition } from "react";
import { createRoot } from "react-dom/client";

function OrderRow({ wrapped }: { wrapped: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = () =>
    startTransition(() => {
      addTransitionType(open ? "close" : "open"); // before the update
      setOpen(!open);
    });
  const panel = (
    <ViewTransition enter="slide-in" exit="slide-out">
      <section>details of A-1001</section>
    </ViewTransition>
  );
  return (
    <>
      <button id="toggle" onClick={toggle}>details</button>
      <button id="plain" onClick={() => setOpen(!open)}>plain</button>
      {open && (wrapped ? <div>{panel}</div> : panel)}
    </>
  );
}

const container = document.createElement("div");
document.body.append(container);
const root = createRoot(container);
const click = (id: string) =>
  act(() => container.querySelector<HTMLButtonElement>(`#${id}`)?.click());
const panel = () => container.querySelector("section")?.outerHTML ?? "(no panel)";
const style = () =>
  container.querySelector("section")?.getAttribute("style") ?? "(no panel)";

console.log(`"startViewTransition" in document: ${"startViewTransition" in document}`);
await act(() => root.render(<OrderRow wrapped={false} />));
await click("toggle");
console.log(`opened in a transition: ${panel()}`);
await click("toggle");

// A stand-in for the browser API that records each call. A browser would capture
// snapshots, run update(), then animate. React's callback also reads document.fonts.
Object.defineProperty(document, "fonts", {
  value: { status: "loaded", ready: Promise.resolve() },
});
Object.assign(document, {
  startViewTransition(options: { update: () => void; types: string[] }) {
    options.update(); // React applies its DOM changes here
    console.log(`  startViewTransition(types: ${options.types.join(", ")})`);
    console.log(`  during: ${style()}`);
    const done = Promise.resolve();
    return { ready: done, finished: done, updateCallbackDone: done };
  },
});
for (const id of ["toggle", "toggle", "plain"]) {
  console.log(`click ${id}:`);
  await click(id);
}
console.log(`after: ${panel()}`);

console.log("wrapped in a <div>, click toggle:");
await act(() => root.render(<OrderRow wrapped={true} key="wrapped" />));
await click("toggle");
console.log(`after: ${panel()}`);

await act(() => root.unmount());
await cleanup();
