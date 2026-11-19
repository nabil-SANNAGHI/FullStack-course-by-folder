// file: examples/2.2/quiz/q1-same-node.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(<p className="price">EUR 12.50</p>));
const first = container.firstChild;
await act(() => root.render(<p className="price sale">EUR 9.90</p>));
const second = container.firstChild;
await act(() => root.render(<h2 className="price sale">EUR 9.90</h2>));
const third = container.firstChild;

console.log(first === second, second === third);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
