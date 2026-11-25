// file: examples/2.11/acme-page-tree.tsx
import { cleanup } from "./dom.ts";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { accessibilityTree, describe, queryAllByRole } from "./a11y.ts";

function AcmePage() {
  return (
    <>
      <header>
        <h1>Acme Orders</h1>
        <label>
          Tenant
          <select defaultValue="north">
            <option value="north">North</option>
          </select>
        </label>
      </header>
      <nav aria-label="Main">
        <a href="/catalog">Catalog</a>
        <a href="/orders">Orders</a>
      </nav>
      <main>
        <section aria-label="Products">
          <ul>
            <li>
              Widget <button type="button">Add Widget to cart</button>
            </li>
          </ul>
        </section>
        <aside aria-label="Cart">
          <p>Your cart is empty.</p>
        </aside>
        <table>
          <caption>Recent orders</caption>
          <thead>
            <tr>
              <th>Order</th>
              <th aria-sort="descending">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>A-0002</td>
              <td>45.00</td>
            </tr>
          </tbody>
        </table>
      </main>
    </>
  );
}

// 1,000 orders plus a header row; only rows 2-11 (orders 1-10) are rendered.
function WindowedOrders({ first, count }: { first: number; count: number }) {
  const ids = Array.from({ length: count }, (_, i) => first + i);
  return (
    <table aria-label="All orders" aria-rowcount={1001}>
      <tbody>
        <tr aria-rowindex={1}>
          <th>Order</th>
        </tr>
        {ids.map((id) => (
          <tr key={id} aria-rowindex={id + 1}>
            <td>{`A-${String(id).padStart(4, "0")}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
await act(() => root.render(<AcmePage />));
console.log(accessibilityTree(container));

await act(() => root.render(<WindowedOrders first={1} count={10} />));
const rows = queryAllByRole(container, "row");
console.log(`\n${queryAllByRole(container, "table").map(describe).join("")}`);
console.log(`rows in the tree: ${rows.length}`);
const last = rows.at(-1);
console.log(`last row: ${last === undefined ? "none" : describe(last)}`);
await act(() => root.unmount());
await cleanup();
