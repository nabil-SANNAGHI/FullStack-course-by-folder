// file: examples/2.1/solutions/ex-pure.test.tsx
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { act, StrictMode } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

// Money and formatMoney copied from Section 2.1.7 (examples never import acme-orders/).
type Money = {
  readonly amountMinor: number; // integer minor units: cents for USD
  readonly currency: string; // ISO 4217 code
};

function formatMoney(money: Money, locale: string): string {
  const { amountMinor, currency } = money;
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${amountMinor}`);
  }
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const scale = format.resolvedOptions().maximumFractionDigits;
  if (scale === undefined) {
    throw new RangeError(`no minor-unit digits known for ${currency}`);
  }
  const digits = String(Math.abs(amountMinor)).padStart(scale + 1, "0");
  const point = digits.length - scale;
  const sign = amountMinor < 0 ? "-" : "";
  const decimal = `${sign}${digits.slice(0, point)}.${digits.slice(point) || "0"}`;
  return format.format(decimal as Intl.StringNumericLiteral);
}

type Product = Readonly<{ id: string; name: string; price: Money }>;

const products: readonly Product[] = [
  { id: "mug", name: "Mug", price: { amountMinor: 1_250, currency: "USD" } },
  { id: "lamp", name: "Lamp", price: { amountMinor: 3_900, currency: "USD" } },
];

// Pure: the output depends on props only.
function CatalogList({ items }: { items: readonly Product[] }) {
  return (
    <ul>
      {items.map((p) => (
        <li key={p.id}>
          {p.name}: {formatMoney(p.price, "en-US")}
        </li>
      ))}
    </ul>
  );
}

// Impure: pushes into a module-level array that survives between renders.
const seen: string[] = [];
function CatalogListImpure({ items }: { items: readonly Product[] }) {
  items.forEach((p) => seen.push(p.name));
  return <p>{seen.join(", ")}</p>;
}

async function renderClient(tree: ReactNode): Promise<string> {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<StrictMode>{tree}</StrictMode>));
  const html = container.innerHTML;
  await act(() => root.unmount());
  return html;
}

before(() => {
  GlobalRegistrator.register();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
});
after(async () => {
  await GlobalRegistrator.unregister();
});

test("renderToString twice gives identical HTML", () => {
  const first = renderToString(<CatalogList items={products} />);
  assert.equal(renderToString(<CatalogList items={products} />), first);
});

test("two client renders under StrictMode give identical innerHTML", async () => {
  const first = await renderClient(<CatalogList items={products} />);
  assert.equal(await renderClient(<CatalogList items={products} />), first);
});

test("server HTML without <!-- --> equals client innerHTML", async () => {
  const server = renderToString(<CatalogList items={products} />);
  const client = await renderClient(<CatalogList items={products} />);
  assert.equal(server.replaceAll("<!-- -->", ""), client);
});

test("an impure component gives different HTML on the second render", (t) => {
  const first = renderToString(<CatalogListImpure items={products} />);
  const second = renderToString(<CatalogListImpure items={products} />);
  t.diagnostic(`first:  ${first}`); // a note line in the test report
  t.diagnostic(`second: ${second}`);
  assert.notEqual(second, first);
});
