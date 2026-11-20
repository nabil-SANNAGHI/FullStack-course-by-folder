// file: examples/2.4/solutions/ex-focus-group.tsx
import { cleanup } from "../dom.ts";
import { act, Fragment, useEffect, useRef } from "react";
import type { FragmentInstance, ReactNode } from "react";
import { createRoot } from "react-dom/client";

type FocusGroupProps = {
  children: ReactNode;
  onActivate: (element: HTMLElement) => void;
};

// No wrapper element: the Fragment ref reaches the first-level children directly.
function FocusGroup({ children, onActivate }: FocusGroupProps) {
  const groupRef = useRef<FragmentInstance>(null);

  useEffect(() => {
    groupRef.current?.focus(); // mount only: a re-render must not move the focus
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (group === null) return;
    function onClick(event: Event) {
      onActivate(event.currentTarget as HTMLElement); // the child that was clicked
    }
    group.addEventListener("click", onClick); // one listener on every first-level child
    return () => group.removeEventListener("click", onClick);
  }, [onActivate]);

  return <Fragment ref={groupRef}>{children}</Fragment>;
}

// Focusable children first: happy-dom focuses the first child, whatever it is.
function StatusFilter({ onActivate }: { onActivate: (element: HTMLElement) => void }) {
  return (
    <FocusGroup onActivate={onActivate}>
      <button name="paid">Paid</button>
      <button name="shipped">Shipped</button>
      <p>Filter orders by status</p>
    </FocusGroup>
  );
}

const label = (element: Element | null) =>
  element?.getAttribute("name") ?? element?.tagName ?? "none";
const toolbar = document.body.appendChild(document.createElement("div"));
const root = createRoot(toolbar);
await act(() => root.render( // no <StrictMode>
  <StatusFilter onActivate={(el) => console.log(`  first handler: ${label(el)}`)} />,
));
console.log(`children: ${[...toolbar.children].map((el) => el.tagName).join(",")}`);
console.log(`focused: ${label(document.activeElement)}`);
console.log("click shipped:");
await act(() => toolbar.querySelector<HTMLElement>("[name=shipped]")?.click());

await act(() => root.render( // a re-render with a new handler
  <StatusFilter onActivate={(el) => console.log(`  second handler: ${label(el)}`)} />,
));
console.log(`after re-render, focused: ${label(document.activeElement)}`);
console.log("click the paragraph:");
await act(() => toolbar.querySelector("p")?.click());

const shipped = toolbar.querySelector<HTMLElement>("[name=shipped]");
await act(() => root.unmount());
console.log("after unmount, click the old shipped node:");
shipped?.click(); // the listener was removed: no handler runs
await cleanup();
