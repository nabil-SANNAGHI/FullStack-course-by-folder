// file: examples/2.4/layout-effect-order.tsx
import { cleanup } from "./dom.ts";
import { act, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

// A real tooltip would measure its box here and move itself before the paint.
function Tooltip({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  console.log(`render "${text}"`);
  useLayoutEffect(() => {
    // happy-dom has no layout engine: the height is always 0 here.
    const height = ref.current?.getBoundingClientRect().height ?? -1;
    console.log(`  layout effect: in DOM ${ref.current?.isConnected}, height ${height}`);
    return () => console.log("  layout cleanup");
  }, [text]);
  useEffect(() => {
    console.log("  effect");
    return () => console.log("  effect cleanup");
  }, [text]);
  return <div ref={ref} role="tooltip">{text}</div>;
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Tooltip text="Ships today" />)); // no <StrictMode>
await act(() => root.render(<Tooltip text="Ships tomorrow" />));
await act(() => root.unmount());
await cleanup();
