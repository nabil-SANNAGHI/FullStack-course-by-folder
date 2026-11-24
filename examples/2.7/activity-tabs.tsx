// file: examples/2.7/activity-tabs.tsx
import { cleanup, sleep, type } from "./dom.ts";
import { act, Activity, Suspense, use, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createFakeApi } from "./fake-api.ts";
import { cached, clearCache } from "./promise-cache.ts";

const api = createFakeApi({ latencyMs: 50 });
const log: string[] = [];

function OrdersTab() {
  // A Suspense source: the request starts the first time this component renders.
  const orders = use(cached("orders", () => api.getOrders("acme-us")));
  return <p>{orders.map((o) => o.id).join(", ")}</p>;
}

function SearchTab() {
  const [text, setText] = useState("");
  useEffect(() => {
    log.push("mount");
    return () => {
      log.push("cleanup");
    };
  }, []);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}

type Tab = "orders" | "search";

function Tabs({ keep }: { keep: boolean }) {
  const [tab, setTab] = useState<Tab>("search");
  const mode = (name: Tab) => (tab === name ? "visible" : "hidden");
  return (
    <>
      <button onClick={() => setTab("orders")}>Orders</button>
      <button onClick={() => setTab("search")}>Search</button>
      <Suspense fallback={<i>loading</i>}>
        {keep ? (
          <>
            <Activity mode={mode("orders")}><OrdersTab /></Activity>
            <Activity mode={mode("search")}><SearchTab /></Activity>
          </>
        ) : tab === "orders" ? <OrdersTab /> : <SearchTab />}
      </Suspense>
    </>
  );
}

for (const keep of [false, true]) {
  console.log(keep ? "with Activity:" : "conditional rendering:");
  const container = document.createElement("div");
  const root = createRoot(container);
  // What is on screen, ignoring the buttons; nodes React hid are marked (hidden).
  const screen = () => [...container.children].slice(2).map((el) => {
    const shown = el instanceof HTMLInputElement ? `input "${el.value}"`
      : el.textContent;
    return el.getAttribute("style")?.includes("none") ? `(hidden) ${shown}` : shown;
  }).join(" | ");
  const click = (name: string) =>
    act(() => [...container.querySelectorAll("button")]
      .find((b) => b.textContent === name)?.click());

  await act(() => root.render(<Tabs keep={keep} />));
  await act(() => sleep(100)); // the user reads the Search tab for a moment
  const input = container.querySelector("input");
  if (input === null) throw new Error("no input");
  await act(() => type(input, "lin"));
  console.log(`  typed:  ${screen()} (requests: ${api.calls})`);
  await click("Orders");
  console.log(`  Orders: ${screen()} [effects: ${log.join(", ")}]`);
  await act(() => sleep(100));
  await click("Search");
  console.log(`  Search: ${screen()} [effects: ${log.join(", ")}]`);
  await act(() => root.unmount());
  log.length = 0;
  api.log.length = 0;
  clearCache();
}
await cleanup();
