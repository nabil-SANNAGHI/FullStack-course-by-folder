// file: examples/2.5/clinic-mutated-value.tsx
import { cleanup } from "./dom.ts";
import { act, createContext, use, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

type Tenant = { id: string; locale: string };
const TenantContext = createContext<Tenant | null>(null);

function Locale() {
  return <p>{use(TenantContext)?.locale}</p>;
}

// Broken: changes the object in place and stores the same object again.
function MutatingProvider({ children }: { children: ReactNode }) {
  const [tenant, setTenant] = useState<Tenant>({ id: "acme-jp", locale: "en-US" });
  function toJapanese() {
    tenant.locale = "ja-JP";
    setTenant(tenant); // Object.is(old, new) is true: nothing to update
  }
  return (
    <TenantContext value={tenant}>
      <button onClick={toJapanese}>Japanese</button>
      {children}
    </TenantContext>
  );
}

// Fixed: a new object with the changed field (Section 2.3.4).
function ReplacingProvider({ children }: { children: ReactNode }) {
  const [tenant, setTenant] = useState<Tenant>({ id: "acme-jp", locale: "en-US" });
  return (
    <TenantContext value={tenant}>
      <button onClick={() => setTenant({ ...tenant, locale: "ja-JP" })}>Japanese</button>
      {children}
    </TenantContext>
  );
}

for (const Provider of [MutatingProvider, ReplacingProvider]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Provider><Locale /></Provider>)); // no <StrictMode>
  await act(() => container.querySelector("button")?.click());
  const locale = container.querySelector("p")?.textContent;
  console.log(`${Provider.name.padEnd(17)} after click: ${locale}`);
  await act(() => root.unmount());
}
await cleanup();
