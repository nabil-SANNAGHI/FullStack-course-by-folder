// file: examples/2.2/solutions/ex-customer-reset.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Customer = { id: string; note: string };
type PageProps = { customer: Customer };

function CustomerNoteForm({ customer }: PageProps) {
  const [draft] = useState(customer.note); // read only at mount (Chapter 2.3)
  return (
    <form data-draft={draft}>
      <textarea aria-label={`Note for ${customer.id}`} defaultValue={draft} />
    </form>
  );
}

// Broken: same type, same slot, so the form for c1 is reused for c2.
function UnkeyedPage({ customer }: PageProps): ReactNode {
  return <CustomerNoteForm customer={customer} />;
}

// Fixed: a new customer id is a new identity, so React mounts a fresh form.
function KeyedPage({ customer }: PageProps): ReactNode {
  return <CustomerNoteForm key={customer.id} customer={customer} />;
}

const c1: Customer = { id: "c1", note: "VIP" };
const c2: Customer = { id: "c2", note: "" };

async function trySwitch(label: string, Page: (props: PageProps) => ReactNode) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Page customer={c1} />));
  await act(() => root.render(<Page customer={c2} />)); // select another customer
  const draft = container.querySelector("form")?.dataset.draft;
  console.log(`${label}: draft for c2 is ${JSON.stringify(draft)}`);
  await act(() => root.unmount());
}

await trySwitch("without key", UnkeyedPage);
await trySwitch("with key   ", KeyedPage);
await GlobalRegistrator.unregister();
