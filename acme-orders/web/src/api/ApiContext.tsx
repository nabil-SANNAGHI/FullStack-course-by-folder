// file: acme-orders/web/src/api/ApiContext.tsx
import { createContext, use } from "react";
import type { ReactNode } from "react";
import type { ApiClient } from "./client.ts";

// Which API the queries talk to: the fake server in the app, a fresh one per test.
const ApiContext = createContext<ApiClient | null>(null);

type ApiProviderProps = { client: ApiClient; children: ReactNode };

export function ApiProvider({ client, children }: ApiProviderProps) {
  return <ApiContext value={client}>{children}</ApiContext>;
}

export function useApi(): ApiClient {
  const client = use(ApiContext);
  if (client === null) throw new Error("useApi must be used inside <ApiProvider>");
  return client;
}
