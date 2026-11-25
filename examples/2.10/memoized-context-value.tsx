// file: examples/2.10/memoized-context-value.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, memo, Profiler, use, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { createRenderLog } from "./render-log.ts";

type TenantValue = { tenant: string; setTenant: (t: string) => void };
const TenantContext = createContext<TenantValue | null>(null);
const log = createRenderLog();

const TenantBadge = memo(function TenantBadge() {
  const value = use(TenantContext);
  return <Profiler id="badge" onRender={log.onRender}><b>{value?.tenant}</b></Profiler>;
});

function App({ memoize }: { memoize: boolean }) {
  const [tenant, setTenant] = useState("acme-retail");
  const [clicks, setClicks] = useState(0); // unrelated to the tenant
  const literal = { tenant, setTenant };
  const memoized = useMemo(() => ({ tenant, setTenant }), [tenant]);
  return (
    <TenantContext value={memoize ? memoized : literal}>
      <button onClick={() => setClicks(clicks + 1)}>clicked {clicks}</button>
      <TenantBadge />
    </TenantContext>
  );
}

for (const memoize of [false, true]) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await act(() => root.render(<App memoize={memoize} />));
  log.clear();
  for (let i = 0; i < 3; i++) await act(() => container.querySelector("button")?.click());
  const value = memoize ? "useMemo value" : "object literal";
  console.log(`${value.padEnd(14)}: badge renders in 3 clicks: ${log.entries.length}`);
  await act(() => root.unmount());
}
await cleanup();
