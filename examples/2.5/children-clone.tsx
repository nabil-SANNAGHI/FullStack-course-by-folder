// file: examples/2.5/children-clone.tsx
import { cleanup } from "./dom.ts";
import { act, Children, cloneElement, isValidElement, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Injected = { open?: boolean; toggle?: () => void; children: ReactNode };

function OldButton({ open = false, toggle, children }: Injected) {
  return <button aria-expanded={open} onClick={toggle}>{children}</button>;
}

function OldPanel({ open = false, children }: Injected) {
  return open ? <div>{children}</div> : null;
}

// Legacy approach: copy each direct child that is a part, adding the state as props.
function OldDisclosure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen(!open);
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    if (child.type !== OldButton && child.type !== OldPanel) return child;
    return cloneElement(child as ReactElement<Injected>, { open, toggle });
  });
}

const layouts = {
  direct: (
    <OldDisclosure>
      <OldButton>Details</OldButton>
      <OldPanel>In 2 days</OldPanel>
    </OldDisclosure>
  ),
  wrapped: (
    <OldDisclosure>
      <div><OldButton>Details</OldButton></div> {/* wrapped for layout */}
      <OldPanel>In 2 days</OldPanel>
    </OldDisclosure>
  ),
};

for (const [name, layout] of Object.entries(layouts)) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(layout));
  await act(() => container.querySelector("button")?.click());
  console.log(`${name.padEnd(7)} after click:`, container.innerHTML);
  await act(() => root.unmount());
}
await cleanup();
