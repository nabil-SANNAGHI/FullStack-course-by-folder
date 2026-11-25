// file: acme-orders/web/src/orders/OrderHistory.tsx
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { lazy, Suspense, useDeferredValue, useState, useTransition } from "react";
import { ViewTransition } from "react";
import type { ReactNode } from "react";
import { useOrderSearch } from "../api/queries.ts";
import { useFormatMoney, useTenant } from "../tenant/TenantContext.tsx";
import { ErrorBoundary } from "../ui/ErrorBoundary.tsx";
import type { Order } from "./OrderTable.tsx";
import { VirtualOrderTable } from "./VirtualOrderTable.tsx";

// Top level, so React loads the chunk once and keeps the result (Section 2.7.6).
const OrderDetails = lazy(() => import("./OrderDetails.tsx"));

// A suspense query needs all three (Section 2.7.3): the fallback while loading, the
// error boundary for a failure, and TanStack Query's reset so Try again refetches.
// The message is generic: the error itself goes to the log, not the screen.
function Boundaries({ what, children }: { what: string; children: ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallback={(_error, tryAgain) => (
            <p role="alert">
              Something went wrong.{" "}
              <button type="button" onClick={tryAgain}>Try again</button>
            </p>
          )}
        >
          <Suspense fallback={<p className="loading">Loading {what}...</p>}>
            {children}
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

type CellsProps = { order: Order; onOpen: (orderId: string) => void };

// One order's cells; VirtualOrderTable owns the <tr> (its key, height and ARIA).
function Cells({ order, onOpen }: CellsProps) {
  const formatMoney = useFormatMoney();
  return (
    <>
      <td>
        {order.optimistic ? "Saving..." : (
          <button type="button" onClick={() => onOpen(order.id)}>{order.id}</button>
        )}
      </td>
      <td>{order.customer}</td>
      <td>{order.placedAt}</td>
      <td>{order.status}</td>
      <td className="total">{formatMoney(order.total)}</td>
    </>
  );
}

type ResultsProps = { text: string; onOpen: (orderId: string) => void };

function Results({ text, onOpen }: ResultsProps) {
  const { data } = useOrderSearch(text); // suspends while this text has no data
  const empty = text === "" ? "No orders yet." : "No orders match.";
  // Windowed: 5,000 orders put about 17 rows in the DOM (Section 2.10.8).
  return (
    <VirtualOrderTable orders={data} empty={empty}>
      {(order) => <Cells order={order} onOpen={onOpen} />}
    </VirtualOrderTable>
  );
}

type Selected = { tenantId: string; orderId: string };

export function OrderHistory() {
  const { id: tenantId } = useTenant();
  const [text, setText] = useState(""); // urgent: the field shows every keystroke
  const searched = useDeferredValue(text); // the results follow in the background
  const isStale = text !== searched;
  const [selected, setSelected] = useState<Selected | null>(null);
  const [isOpening, startTransition] = useTransition();
  // An order selected under another tenant is not shown under this one.
  const orderId = selected?.tenantId === tenantId ? selected.orderId : null;

  const open = (id: string) =>
    startTransition(() => setSelected({ tenantId, orderId: id }));
  const close = () => startTransition(() => setSelected(null));

  return (
    <section aria-label="Order history">
      <h2>Order history</h2>
      <label>
        Search{" "}
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {isStale && <p className="updating">Updating...</p>}
      {/* key: another tenant gets new boundaries, so its fallback, never old rows */}
      <Boundaries key={tenantId} what="orders">
        <Results text={searched} onOpen={open} />
      </Boundaries>
      {isOpening && <p className="opening">Opening order...</p>}
      {/* Mounted before any order is open: in a transition, React then keeps the
          current screen until the chunk and the order are ready (Section 2.7.4). */}
      <Boundaries key={`${tenantId} details`} what="order">
        {orderId !== null && (
          <ViewTransition key={orderId} enter="slide-in" exit="slide-out">
            <OrderDetails orderId={orderId} onClose={close} />
          </ViewTransition>
        )}
      </Boundaries>
    </section>
  );
}
