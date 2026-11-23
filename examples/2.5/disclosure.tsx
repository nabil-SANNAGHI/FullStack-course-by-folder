// file: examples/2.5/disclosure.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

type DisclosureState = { open: boolean; toggle: () => void };
const DisclosureContext = createContext<DisclosureState | null>(null); // private

function useDisclosure(part: string): DisclosureState {
  const state = use(DisclosureContext);
  if (state === null) throw new Error(`<${part}> must be used inside <Disclosure>`);
  return state;
}

// The root owns the state and provides it to whatever parts are inside.
function Disclosure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen(!open);
  return <DisclosureContext value={{ open, toggle }}>{children}</DisclosureContext>;
}

function DisclosureButton({ children }: { children: ReactNode }) {
  const { open, toggle } = useDisclosure("Disclosure.Button");
  return <button aria-expanded={open} onClick={toggle}>{children}</button>;
}

function DisclosurePanel({ children }: { children: ReactNode }) {
  const { open } = useDisclosure("Disclosure.Panel");
  return open ? <div>{children}</div> : null;
}

// Static properties: TypeScript adds them to the function's type automatically.
Disclosure.Button = DisclosureButton;
Disclosure.Panel = DisclosurePanel;

// The user decides the layout: here the panel comes before the button.
const details = (
  <Disclosure>
    <Disclosure.Panel>In 2 days</Disclosure.Panel>
    <p>A-1</p>
    <Disclosure.Button>Details</Disclosure.Button>
  </Disclosure>
);

const container = document.createElement("div");
const root = createRoot(container);
const show = (when: string) => {
  for (const section of container.querySelectorAll("section")) {
    console.log(when, section.innerHTML);
  }
};
// Two roots on one page, each with its own state. No <StrictMode>.
const page = <><section>{details}</section><section>{details}</section></>;
await act(() => root.render(page));
show("before:");
await act(() => container.querySelector("button")?.click()); // first button only
show("after: ");
await act(() => root.unmount());

try {
  renderToString(<Disclosure.Panel>In 2 days</Disclosure.Panel>); // no root
} catch (error) {
  console.log("thrown:", error instanceof Error ? error.message : error);
}
await cleanup();
