// file: examples/2.5/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup } from "./dom.ts";
import { act, createContext, use, useReducer, useState } from "react";
import type { ComponentType, Dispatch, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

type Tenant = { readonly id: string; readonly currency: string; readonly locale: string };
const renders = { badge: 0, count: 0, add: 0 }; // demo only

// Context: createContext once, at module level, not exported. `null` default: no
// meaningful fallback exists, and a default tenant would show another tenant's data.
const TenantContext = createContext<Tenant | null>(null);

// Provider component: the context object rendered as an element (React 19).
function TenantProvider({ tenant, children }: { tenant: Tenant; children: ReactNode }) {
  return <TenantContext value={tenant}>{children}</TenantContext>;
}

// Fail-fast hook: a missing provider throws here, with a clear message.
function useTenant(): Tenant {
  const tenant = use(TenantContext); // nearest provider above, else the default
  if (tenant === null) throw new Error("useTenant must be used inside <TenantProvider>");
  return tenant; // narrowed to Tenant
}

function Price({ minor }: { minor: number }) {
  const { currency, locale } = useTenant(); // no middle layer passes tenant or locale
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 0;
  return <>{format.format(minor / 10 ** digits)}</>;
}

// Split contexts by change frequency; state apart from dispatch (stable function).
const CountContext = createContext<number | null>(null);
const DispatchContext = createContext<Dispatch<"added"> | null>(null);

function CartProvider({ children }: { children: ReactNode }) {
  const [count, dispatch] = useReducer((n: number, _action: "added") => n + 1, 0);
  return (
    <DispatchContext value={dispatch}>
      <CountContext value={count}>{children}</CountContext>
    </DispatchContext>
  );
}

function CartCount() {
  renders.count += 1;
  return <p>{use(CountContext)} in cart</p>; // re-renders on every add
}

function AddButton() {
  renders.add += 1;
  const dispatch = use(DispatchContext); // never changes: renders once
  return <button onClick={() => dispatch?.("added")}>Add</button>;
}

// Compound components: the root owns state and shares it through a private context;
// parts read it at any depth and throw outside the root. The user arranges them.
const OpenContext = createContext<{ open: boolean; toggle: () => void } | null>(null);
function Details({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = { open, toggle: () => setOpen(!open) };
  return <OpenContext value={value}>{children}</OpenContext>;
}
function useDetails(part: string) {
  const state = use(OpenContext);
  if (state === null) throw new Error(`<${part}> must be used inside <Details>`);
  return state;
}
Details.Button = function DetailsButton({ children }: { children: ReactNode }) {
  const { open, toggle } = useDetails("Details.Button");
  return <button aria-expanded={open} onClick={toggle}>{children}</button>;
};
Details.Panel = function DetailsPanel({ children }: { children: ReactNode }) {
  return useDetails("Details.Panel").open ? <div>{children}</div> : null;
};

// Render prop: the component owns the loop and keys; the caller renders each item.
function List<T>(props: { items: T[]; getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode }) {
  return <ul>{props.items.map((item) => <li key={props.getKey(item)}>
    {props.renderItem(item)}</li>)}</ul>;
}

// HOC: older code. Call it at module level, never in render (new type, lost state).
function withTenant<P extends object>(Inner: ComponentType<P & { tenant: Tenant }>) {
  return (props: P) => <Inner {...props} tenant={useTenant()} />;
}
const Badge = withTenant(({ tenant }: { tenant: Tenant }) => {
  renders.badge += 1;
  return <p>{tenant.id}</p>;
});

// Composition: layers place `children` and slots; the owner builds the leaves.
function Card({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <section><h2>{title}</h2>{children}</section>;
}

const jp: Tenant = { id: "acme-jp", currency: "JPY", locale: "ja-JP" }; // stable value
const orders = [{ id: "A-1", minor: 12500 }, { id: "B-2", minor: 900 }];

const app = (
  <TenantProvider tenant={jp}>
    <Badge />
    <CartProvider><CartCount /><AddButton /></CartProvider>
    <Card title="Orders">
      <List items={orders} getKey={(order) => order.id}
        renderItem={(order) => <>{order.id} <Price minor={order.minor} /></>} />
    </Card>
    <Details>
      <Details.Panel>Ships in 2 days</Details.Panel>
      <Details.Button>Details</Details.Button>
    </Details>
  </TenantProvider>
);

const container = document.createElement("div");
const root = createRoot(container);
await act(() => root.render(app)); // no <StrictMode>, so counts are not doubled
const [add, details] = container.querySelectorAll("button");
if (add === undefined || details === undefined) throw new Error("no buttons");
for (let click = 0; click < 3; click += 1) await act(() => add.click());
await act(() => details.click());
for (const element of container.children) console.log(element.outerHTML);
console.log("renders:", JSON.stringify(renders));
await act(() => root.unmount());

try {
  renderToString(<Price minor={100} />); // a reader outside the provider
} catch (error) {
  console.log("thrown:", error instanceof Error ? error.message : error);
}
await cleanup();
