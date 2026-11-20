// file: examples/2.4/solutions/ex-customer-lookup.tsx
import { cleanup, sleep } from "../dom.ts";
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

type Customer = { id: string; name: string };
const delays: Record<string, number> = { "C-1": 60, "C-2": 10 }; // C-1 answers last
const names: Record<string, string> = { "C-1": "Ana Silva", "C-2": "Ben Okafor" };

// Fake API: answers after a fixed delay, or rejects with an AbortError when aborted.
function fetchCustomer(id: string, signal: AbortSignal): Promise<Customer> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve({ id, name: names[id] ?? "?" }), delays[id]);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Request aborted", "AbortError"));
    });
  });
}

type LookupProps = { customerId: string };
function View({ customerId, customer }: LookupProps & { customer: Customer | null }) {
  return <p>Customer {customerId}: {customer?.name ?? "loading"}</p>;
}

// Broken: every response is applied, in whatever order it arrives.
function Broken({ customerId }: LookupProps) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  useEffect(() => {
    void fetchCustomer(customerId, new AbortController().signal).then(setCustomer);
  }, [customerId]);
  return <View customerId={customerId} customer={customer} />;
}

// Fixed: the cleanup aborts the previous run's request; only AbortError is ignored.
function Fixed({ customerId }: LookupProps) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const request = fetchCustomer(customerId, controller.signal);
    request.then(setCustomer).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      throw error; // a real failure must not disappear
    });
    return () => controller.abort();
  }, [customerId]);
  return <View customerId={customerId} customer={customer} />;
}

for (const Lookup of [Broken, Fixed]) {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(<Lookup customerId="C-1" />)); // no <StrictMode>
  await act(() => root.render(<Lookup customerId="C-2" />)); // typed C-2 at once
  await act(() => sleep(80)); // both responses are due: C-2 after 10 ms, C-1 after 60
  console.log(`${Lookup.name}: ${container.textContent}`);
  await act(() => root.unmount());
}
await cleanup();
