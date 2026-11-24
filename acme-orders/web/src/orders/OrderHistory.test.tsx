// file: acme-orders/web/src/orders/OrderHistory.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { act } from "react";
import { createTestQueryClient, waitFor, withQuery } from "../../test/query.tsx";
import { click, render, type } from "../../test/render.tsx";
import { withTenant } from "../../test/tenant.tsx";
import type { FetchFn } from "../api/client.ts";
import { createFakeServer } from "../api/fake-server.ts";
import type { Tenant } from "../tenant/TenantContext.tsx";
import { OrderHistory } from "./OrderHistory.tsx";

const demo: Tenant = { id: "acme-demo", currency: "USD", locale: "en-US" };
const jp: Tenant = { id: "acme-jp", currency: "JPY", locale: "ja-JP" };

// Holds every request until release(), so a test decides when data arrives and can
// look at the fallback for as long as it needs. No timers, so no flaky waits.
function holdRequests(fetch: FetchFn) {
  const waiting: (() => void)[] = [];
  return {
    fetch: (async (path, init) => {
      await new Promise<void>((go) => waiting.push(go));
      return fetch(path, init);
    }) satisfies FetchFn,
    held: () => waiting.length,
    release: () => act(() => waiting.splice(0).forEach((go) => go())),
  };
}

const texts = (container: HTMLElement, selector: string) =>
  Array.from(container.querySelectorAll(selector), (element) => element.textContent);
const ids = (container: HTMLElement) => texts(container, "tbody td:first-child");

function button(container: HTMLElement, name: string): HTMLButtonElement {
  const found = [...container.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === name,
  );
  if (found === undefined) throw new Error(`no button "${name}"`);
  return found;
}

async function setup(server = createFakeServer()) {
  const requests = holdRequests(server.fetch);
  const client = createTestQueryClient(); // one cache, even when the tenant changes
  const page = (tenant: Tenant) =>
    withQuery(withTenant(<OrderHistory />, tenant), { fetch: requests.fetch, client });
  const rendered = await render(page(demo));
  const switchTo = (tenant: Tenant) => rendered.rerender(page(tenant));
  return { ...rendered, server, requests, switchTo };
}

test("shows the fallback, then the orders", async () => {
  const { container, requests, unmount } = await setup();
  assert.deepEqual(texts(container, ".loading"), ["Loading orders..."]);
  await requests.release();
  await waitFor(() => ids(container).length === 3);
  assert.deepEqual(ids(container), ["A-1002", "A-1003", "A-1001"]);
  assert.deepEqual(texts(container, ".loading"), []);
  await unmount();
});

test("a search keeps the old rows, marked as updating, not a fallback", async () => {
  const { container, requests, server, unmount } = await setup();
  await requests.release();
  await waitFor(() => ids(container).length === 3);
  const search = container.querySelector("input");
  if (search === null) throw new Error("no search field");
  await type(search, "bay");
  assert.equal(search.value, "bay"); // the field is urgent: it shows the text at once
  assert.deepEqual(texts(container, ".updating"), ["Updating..."]);
  assert.deepEqual(ids(container), ["A-1002", "A-1003", "A-1001"]); // the old rows
  let sawFallback = false;
  await waitFor(() => requests.held() === 1);
  await requests.release();
  await waitFor(() => {
    sawFallback ||= container.querySelector(".loading") !== null;
    return ids(container).length === 1;
  });
  assert.deepEqual(ids(container), ["A-1001"]);
  assert.equal(sawFallback, false);
  assert.deepEqual(texts(container, ".updating"), []);
  assert.equal(server.requests.at(-1), "GET /api/tenants/acme-demo/orders?q=bay");
  await unmount();
});

test("a failed load shows the error fallback, and Try again loads", async (t) => {
  // React and ErrorBoundary report the caught error with console.error: expected here.
  t.mock.method(console, "error", () => {});
  const server = createFakeServer();
  server.failNext(1);
  const { container, requests, unmount } = await setup(server);
  await requests.release();
  await waitFor(() => container.querySelector("[role=alert]") !== null);
  assert.deepEqual(texts(container, "[role=alert]"), ["Something went wrong. Try again"]);
  await click(button(container, "Try again"));
  assert.deepEqual(texts(container, ".loading"), ["Loading orders..."]);
  await waitFor(() => requests.held() === 1);
  await requests.release();
  await waitFor(() => ids(container).length === 3);
  assert.equal(server.requests.length, 2); // the 503, then the retry
  await unmount();
});

test("a tenant switch shows the fallback, never the previous tenant's rows", async () => {
  const { container, requests, switchTo, unmount } = await setup();
  await requests.release();
  await waitFor(() => ids(container).length === 3);
  await switchTo(jp);
  assert.deepEqual(ids(container), []);
  assert.deepEqual(texts(container, ".loading"), ["Loading orders..."]);
  await requests.release();
  await waitFor(() => ids(container).length === 2);
  assert.deepEqual(ids(container), ["J-2001", "J-2002"]);
  await unmount();
});

test("opening an order loads the lazy details inside a transition", async () => {
  const { container, requests, server, unmount } = await setup();
  await requests.release();
  await waitFor(() => ids(container).length === 3);
  await click(button(container, "A-1001"));
  // Pending, not a fallback: the transition keeps the screen while the chunk and the
  // order load.
  assert.deepEqual(texts(container, ".opening"), ["Opening order..."]);
  await waitFor(() => requests.held() === 1); // the chunk is in; the order is asked for
  assert.deepEqual(texts(container, ".loading"), []);
  await requests.release();
  await waitFor(() => container.querySelector("aside") !== null);
  assert.deepEqual(texts(container, "aside dd"), [
    "Bayside Cafe",
    "2026-11-18",
    "shipped",
    "$124.50",
  ]);
  assert.deepEqual(texts(container, ".opening"), []);
  assert.equal(server.requests.at(-1), "GET /api/tenants/acme-demo/orders/A-1001");
  await click(button(container, "Close"));
  await waitFor(() => container.querySelector("aside") === null);
  await unmount();
});
