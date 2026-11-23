// file: examples/2.5/context-rerenders.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Tenant = { id: string; locale: string };
const TenantContext = createContext<Tenant | null>(null);
const usTenant: Tenant = { id: "acme-us", locale: "en-US" };
const jpTenant: Tenant = { id: "acme-jp", locale: "ja-JP" };
const renders = { middle: 0, reader: 0, other: 0 }; // demo only

function Reader() {
  renders.reader += 1;
  return <p>{use(TenantContext)?.id}</p>;
}

function Other() {
  renders.other += 1; // reads no context
  return <p>static</p>;
}

function Middle() {
  renders.middle += 1;
  return <section><Reader /><Other /></section>;
}

// 1. Each click switches the tenant: the value really changes.
function Switching({ children }: { children: ReactNode }) {
  const [tenant, setTenant] = useState(usTenant);
  const next = tenant === usTenant ? jpTenant : usTenant;
  return (
    <TenantContext value={tenant}>
      <button onClick={() => setTenant(next)}>Switch</button>
      {children}
    </TenantContext>
  );
}

// 2. Each click changes unrelated state; the value is a new object every render.
function Literal({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  return (
    <TenantContext value={{ id: "acme-us", locale: "en-US" }}>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      {children}
    </TenantContext>
  );
}

// 3. The same unrelated state; the value is a module-level constant.
function Constant({ children }: { children: ReactNode }) {
  const [clicks, setClicks] = useState(0);
  return (
    <TenantContext value={usTenant}>
      <button onClick={() => setClicks(clicks + 1)}>{clicks}</button>
      {children}
    </TenantContext>
  );
}

for (const Provider of [Switching, Literal, Constant]) {
  Object.assign(renders, { middle: 0, reader: 0, other: 0 });
  const container = document.createElement("div");
  const root = createRoot(container);
  // <Middle /> is created here and passed as children (Section 2.5.2).
  await act(() => root.render(<Provider><Middle /></Provider>)); // no <StrictMode>
  for (let click = 0; click < 3; click += 1) {
    await act(() => container.querySelector("button")?.click());
  }
  const counts = Object.entries(renders).map(([name, n]) => `${name} ${n}`);
  console.log(`${Provider.name.padEnd(9)} after mount and 3 clicks:`, counts.join(", "));
  await act(() => root.unmount());
}
await cleanup();
