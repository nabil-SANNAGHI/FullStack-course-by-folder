// file: acme-orders/web/src/main.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApiProvider } from "./api/ApiContext.tsx";
import { createApiClient } from "./api/client.ts";
import { createFakeServer } from "./api/fake-server.ts";
import { App } from "./App.tsx";
import "./ui/tokens.css"; // the design tokens, once for the whole app (Section 2.11.8)

// Module level: one cache and one fake server for the life of the page. Created inside
// a component, every render would start with an empty cache.
const queryClient = new QueryClient();
// Slow and unreliable on purpose, so the loading, error and saving states show up.
// Queries retry 3 times, so a failed read is rare; a failed order is not (no retry).
const server = createFakeServer({ latencyMs: 400, failureRate: 0.1 });
const api = createApiClient(server.fetch);

const container = document.getElementById("root");
if (container === null) {
  throw new Error("index.html has no element with id=\"root\"");
}
createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ApiProvider client={api}>
        <App />
      </ApiProvider>
    </QueryClientProvider>
  </StrictMode>,
);
