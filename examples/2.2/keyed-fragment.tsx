// file: examples/2.2/keyed-fragment.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, Fragment } from "react";
import { createRoot } from "react-dom/client";

GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type SummaryRow = { id: string; label: string; display: string };

// Each row is two siblings, <dt> and <dd>; the keyed Fragment groups them
// without adding a DOM node, which a <dl> would not allow anyway.
function OrderSummary({ rows }: { rows: readonly SummaryRow[] }) {
  return (
    <dl>
      {rows.map((row) => (
        <Fragment key={row.id}>
          <dt>{row.label}</dt>
          <dd>{row.display}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

const subtotal = { id: "subtotal", label: "Subtotal", display: "EUR 42.00" };
const discount = { id: "discount", label: "Discount", display: "-EUR 2.00" };
const total = { id: "total", label: "Total", display: "EUR 40.00" };

const container = document.createElement("div");

function show(label: string): void {
  const children = [...(container.querySelector("dl")?.children ?? [])];
  const tags = children.map((el) => el.tagName).join(" ");
  const pairs = [...container.querySelectorAll("dt")]
    .map((dt) => `${dt.textContent} ${dt.nextElementSibling?.textContent}`)
    .join(" | ");
  console.log(`${label}: <dl> children ${tags}`);
  console.log(`${label}: ${pairs}`);
}

const root = createRoot(container);
await act(() => root.render(<OrderSummary rows={[subtotal, discount, total]} />));
const totalDt = [...container.querySelectorAll("dt")].at(-1);
show("first ");

await act(() => root.render(<OrderSummary rows={[total, subtotal, discount]} />));
show("second");
const firstDt = container.querySelector("dt");
console.log(`Total <dt> moved, not recreated: ${firstDt === totalDt}`);
await act(() => root.unmount());
await GlobalRegistrator.unregister();
