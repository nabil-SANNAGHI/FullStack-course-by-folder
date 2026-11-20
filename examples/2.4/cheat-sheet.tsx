// file: examples/2.4/cheat-sheet.tsx
// Test setup first: react-dom checks for a DOM once, when it is loaded.
import { cleanup, sleep } from "./dom.ts";
import {
  act, useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef, useState,
  type Ref,
} from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

let log: string[] = []; // demo only

// Custom hook: a `use...` function that calls hooks. It shares logic, not state.
function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  // Effect: keeps the component in sync with an external system while on screen.
  // Setup runs after the commit; the cleanup undoes it (one abort removes both
  // listeners). `[]`: the setup reads no reactive value.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("online", () => setOnline(true), { signal });
    window.addEventListener("offline", () => setOnline(false), { signal });
    return () => controller.abort();
  }, []);
  return online;
}

// Fake API: A answers after 40 ms, B after 10 ms, so A's response arrives last.
function fetchLines(id: string): Promise<string> {
  const delay = id === "A-1" ? 40 : 10;
  return new Promise((resolve) => setTimeout(() => resolve(`lines of ${id}`), delay));
}

function OrderPanel({ orderId, locale }: { orderId: string; locale: string }) {
  const [lines, setLines] = useState("loading");
  // Effect Event: sees the latest locale; called only from effects; never listed.
  const onLoaded = useEffectEvent((id: string) => log.push(`loaded ${id} (${locale})`));
  // List every reactive value the setup reads; Object.is decides whether it re-runs.
  useEffect(() => {
    let ignore = false; // race fix: the cleanup marks this run's response as stale
    void fetchLines(orderId).then((result) => {
      if (ignore) return log.push(`ignored ${orderId}`);
      setLines(result);
      onLoaded(orderId);
    });
    return () => {
      ignore = true;
    };
  }, [orderId]);
  return <p>{orderId}: {lines}</p>;
}

type SearchHandle = { focus: () => void };
// Prefer props, then a DOM ref, then an imperative handle: commands, never data.
function SearchBox({ ref }: { ref: Ref<SearchHandle> }) { // ref as a prop (React 19)
  const input = useRef<HTMLInputElement>(null); // DOM ref: set during the commit
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  return <input ref={input} aria-label="search" />;
}

function Cart() {
  const [skus, setSkus] = useState<string[]>([]);
  const online = useOnlineStatus();
  const clicks = useRef(0); // ref: kept between renders; changing it renders nothing
  const search = useRef<SearchHandle>(null);
  const inputs = useRef(new Map<string, HTMLInputElement>());
  // useLayoutEffect runs after the DOM change, before the paint and before effects.
  // Use it only to measure and adjust when useEffect visibly flickers.
  useLayoutEffect(() => void log.push("layout effect"), []);
  useEffect(() => void log.push("effect"), []);
  function add(sku: string) {
    clicks.current += 1; // read and write refs in handlers and effects, not in render
    // The click causes the focus, so it lives in the handler, not in an effect;
    // flushSync commits now, so the new input exists before focus().
    flushSync(() => setSkus((previous) => [...previous, sku]));
    inputs.current.get(sku)?.focus();
    log.push(`clicks ${clicks.current}`);
  }
  return (
    <section>
      {/* Derived values are computed during render, never copied by an effect. */}
      <p>{online ? "online" : "offline"}, {skus.length} lines</p>
      <SearchBox ref={search} />
      <button onClick={() => add("mug")}>Add mug</button>
      <button onClick={() => search.current?.focus()}>Find</button>
      {skus.map((sku) => (
        <input
          key={sku}
          aria-label={sku}
          // Ref callback: called with the node; its returned cleanup runs on removal.
          ref={(node) => {
            if (node) inputs.current.set(sku, node);
            return () => {
              inputs.current.delete(sku);
            };
          }}
        />
      ))}
    </section>
  );
}

// Focus needs a container attached to the document.
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const focused = () => document.activeElement?.getAttribute("aria-label") ?? "none";
function show(step: string) {
  const text = container.querySelector("p")?.textContent;
  const entries = log.join(", ") || "-";
  console.log(`${step.padEnd(8)} ${text}; focus ${focused()}; log: ${entries}`);
  log = [];
}

await act(() => root.render(<Cart />)); // no <StrictMode>, so setup runs once
show("mount");
await act(() => window.dispatchEvent(new Event("offline")));
show("offline");
const [addButton, findButton] = container.querySelectorAll("button");
if (addButton === undefined || findButton === undefined) throw new Error("no buttons");
await act(() => addButton.click());
show("add");
await act(() => findButton.click());
show("find");
await act(() => root.render(<OrderPanel orderId="A-1" locale="en-US" />));
await act(() => root.render(<OrderPanel orderId="B-2" locale="de-DE" />));
await act(() => sleep(60)); // both responses arrive; only the order matters
show("race");
await act(() => root.unmount());
await cleanup();
