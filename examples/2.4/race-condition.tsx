// file: examples/2.4/race-condition.tsx
import { cleanup, sleep } from "./dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

type Order = { id: string; lines: string };
const delays: Record<string, number> = { "A-1": 60, "B-2": 10 }; // A answers last
const stored: Record<string, string> = { "A-1": "2 x Mug", "B-2": "1 x Lamp" };
let log: string[] = []; // demo only

// Fake API: answers after a fixed delay, or rejects with an AbortError when aborted.
function fetchOrder(id: string, signal?: AbortSignal): Promise<Order> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve({ id, lines: stored[id] ?? "" }), delays[id]);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      log.push(`aborted ${id}`);
      reject(new DOMException("Request aborted", "AbortError"));
    });
  });
}

type PanelProps = { orderId: string };
function View({ orderId, order }: PanelProps & { order: Order | null }) {
  return <p>Order {orderId}: {order?.lines ?? "loading"}</p>;
}

// Broken: every response is applied, in whatever order it arrives.
function BrokenPanel({ orderId }: PanelProps) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    void fetchOrder(orderId).then((result) => {
      log.push(`applied ${result.id}`);
      setOrder(result);
    });
  }, [orderId]);
  return <View orderId={orderId} order={order} />;
}

// Fix 1: cleanup marks the old run as stale; its response is ignored.
function FlagPanel({ orderId }: PanelProps) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    let ignore = false;
    void fetchOrder(orderId).then((result) => {
      if (ignore) return log.push(`ignored ${result.id}`);
      log.push(`applied ${result.id}`);
      setOrder(result);
    });
    return () => {
      ignore = true;
    };
  }, [orderId]);
  return <View orderId={orderId} order={order} />;
}

// What if the cleanup is removed? Nothing ever sets the flag.
function FlagNoCleanupPanel({ orderId }: PanelProps) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    const ignore = false;
    void fetchOrder(orderId).then((result) => {
      if (ignore) return log.push(`ignored ${result.id}`);
      log.push(`applied ${result.id}`);
      setOrder(result);
    });
  }, [orderId]);
  return <View orderId={orderId} order={order} />;
}

// Fix 2: cleanup aborts the old request; the abort error is expected and ignored.
function AbortPanel({ orderId }: PanelProps) {
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchOrder(orderId, controller.signal).then((result) => {
      log.push(`applied ${result.id}`);
      setOrder(result);
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      throw error;
    });
    return () => controller.abort();
  }, [orderId]);
  return <View orderId={orderId} order={order} />;
}

const panels = [BrokenPanel, FlagPanel, FlagNoCleanupPanel, AbortPanel];
for (const Panel of panels) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Panel orderId="A-1" />)); // no <StrictMode>
  await act(() => root.render(<Panel orderId="B-2" />)); // the packer clicks B at once
  await act(() => sleep(80)); // both fake responses arrive: B after 10 ms, A after 60
  console.log(`${Panel.name}: ${log.join(", ")}`);
  console.log(`  screen: ${container.textContent}`);
  log = [];
  await act(() => root.unmount());
}
await cleanup();
