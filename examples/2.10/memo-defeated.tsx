// file: examples/2.10/memo-defeated.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, memo, Profiler, use, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

const log = createRenderLog();
const TenantContext = createContext("acme-retail");

const Control = memo(function Control({ title }: { title: string }) {
  return <Profiler id="control" onRender={log.onRender}><h2>{title}</h2></Profiler>;
});
const Styled = memo(function Styled({ style }: { style: CSSProperties }) {
  return <Profiler id="style" onRender={log.onRender}><p style={style}>12</p></Profiler>;
});
const Card = memo(function Card({ children }: { children: ReactNode }) {
  return <Profiler id="children" onRender={log.onRender}><div>{children}</div></Profiler>;
});
const TenantBadge = memo(function TenantBadge() {
  const tenant = use(TenantContext);
  return <Profiler id="context" onRender={log.onRender}><b>{tenant}</b></Profiler>;
});

function Parent() {
  const [count, setCount] = useState(0);
  return (
    <TenantContext value={count % 2 === 0 ? "acme-retail" : "acme-bulk"}>
      <button onClick={() => setCount(count + 1)}>clicked {count}</button>
      <Control title="Orders" />
      <Styled style={{ fontWeight: "bold" }} />
      <Card>
        <span>3 orders</span>
      </Card>
      <TenantBadge />
    </TenantContext>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<Parent />));
const button = container.querySelector("button");
if (button === null) throw new Error("not rendered");
log.clear();
for (let i = 0; i < 3; i++) await act(() => button.click());
const counts = log.counts();
for (const id of ["control", "style", "children", "context"]) {
  console.log(`${id.padEnd(8)} renders in 3 clicks: ${counts[id] ?? 0}`);
}
await act(() => root.unmount());
await cleanup();
