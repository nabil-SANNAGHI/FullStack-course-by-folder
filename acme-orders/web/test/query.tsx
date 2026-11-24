// file: acme-orders/web/test/query.tsx
import "./dom.ts"; // first: TanStack Query checks for a window once, when it is loaded
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import type { ReactNode } from "react";
import { ApiProvider } from "../src/api/ApiContext.tsx";
import { createApiClient } from "../src/api/client.ts";
import type { FetchFn } from "../src/api/client.ts";
import { createFakeServer } from "../src/api/fake-server.ts";

// A new cache per test, so no test sees another's data, and no retries: a failure
// shows at once instead of after three retries with growing delays.
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

type QueryOptions = { fetch?: FetchFn; client?: QueryClient };

// Wraps UI as main.tsx does: a query cache, and an API over a fake server with no
// latency (demoSeed data) unless the test passes its own fetch.
export function withQuery(ui: ReactNode, options: QueryOptions = {}): ReactNode {
  const { fetch = createFakeServer().fetch, client = createTestQueryClient() } = options;
  return (
    <QueryClientProvider client={client}>
      <ApiProvider client={createApiClient(fetch)}>{ui}</ApiProvider>
    </QueryClientProvider>
  );
}

// Lets timers run, inside act, until `done()` is true. The fake server answers on a
// timer and TanStack Query tells React on another, so one tick is rarely enough. It
// counts ticks, not milliseconds: no wall-clock timing, so no flaky waits.
export async function waitFor(done: () => boolean, maxTicks = 50): Promise<void> {
  for (let tick = 0; tick < maxTicks; tick += 1) {
    if (done()) return;
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  }
  if (!done()) throw new Error(`waitFor: still not done after ${maxTicks} ticks`);
}

// A fetch that holds every POST until release(), so a test can look at the screen
// while a write is in flight. Reads pass straight through. held() counts the waiting.
export function holdWrites(fetch: FetchFn) {
  const waiting: (() => void)[] = [];
  return {
    held: () => waiting.length,
    fetch: (async (path, init) => {
      if (init?.method === "POST") await new Promise<void>((go) => waiting.push(go));
      return fetch(path, init);
    }) satisfies FetchFn,
    release: () => waiting.splice(0).forEach((go) => go()),
  };
}
