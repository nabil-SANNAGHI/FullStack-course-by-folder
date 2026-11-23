// file: examples/2.5/hoc-in-render.tsx
import { cleanup, type } from "./dom.ts";
import { act, createContext, use, useState, type ComponentType } from "react";
import { createRoot } from "react-dom/client";

type Tenant = { readonly id: string };
const TenantContext = createContext<Tenant>({ id: "none" });

// The same HOC as in with-tenant.tsx, shortened.
function withTenant<P extends { tenant: Tenant }>(Component: ComponentType<P>) {
  return function WithTenant(props: Omit<P, "tenant">) {
    return <Component {...({ ...props, tenant: use(TenantContext) } as P)} />;
  };
}

// A field with its own state; it needs the tenant only for its label.
function NoteField({ tenant }: { tenant: Tenant }) {
  const [note, setNote] = useState("");
  return (
    <label>
      {`Note for ${tenant.id}`}
      <input value={note} onChange={(event) => setNote(event.target.value)} />
    </label>
  );
}

function BrokenOrderPage() {
  const [saves, setSaves] = useState(0);
  const NoteWithTenant = withTenant(NoteField); // mistake: a new component every render
  return (
    <>
      <NoteWithTenant />
      <button onClick={() => setSaves(saves + 1)}>{`Saves: ${saves}`}</button>
    </>
  );
}

const NoteWithTenant = withTenant(NoteField); // fix: once, at module level
function FixedOrderPage() {
  const [saves, setSaves] = useState(0);
  return (
    <>
      <NoteWithTenant />
      <button onClick={() => setSaves(saves + 1)}>{`Saves: ${saves}`}</button>
    </>
  );
}

const tenant: Tenant = { id: "acme-us" };
for (const Page of [BrokenOrderPage, FixedOrderPage]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<TenantContext value={tenant}><Page /></TenantContext>));
  const input = container.querySelector("input");
  if (input) await act(() => type(input, "Leave at door"));
  const typed = container.querySelector("input")?.value;
  await act(() => container.querySelector("button")?.click()); // parent re-renders
  const after = container.querySelector("input")?.value;
  console.log(`${Page.name.padEnd(15)} typed="${typed}", after click="${after}"`);
  await act(() => root.unmount());
}
await cleanup();
