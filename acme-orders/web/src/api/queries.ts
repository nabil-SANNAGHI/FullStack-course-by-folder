// file: acme-orders/web/src/api/queries.ts
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import type { Money } from "../domain/money.ts";
import type { Order } from "../orders/OrderTable.tsx";
import { useTenant } from "../tenant/TenantContext.tsx";
import { useApi } from "./ApiContext.tsx";
import type { ApiClient, OrderInput } from "./client.ts";

// Every key starts with the tenant, so one tenant's cache entry never serves another,
// and invalidating ["tenants", id] reaches everything of that tenant (Section 2.6.4).
const all = (tenantId: string) => ["tenants", tenantId] as const;
const orders = (tenantId: string) => [...all(tenantId), "orders"] as const;
export const queryKeys = {
  all,
  products: (tenantId: string) => [...all(tenantId), "products"] as const,
  orders,
  // Under orders(tenantId): invalidating the orders reaches searches and details too.
  orderSearch: (tenantId: string, text: string) =>
    [...orders(tenantId), "search", text] as const,
  order: (tenantId: string, orderId: string) =>
    [...orders(tenantId), "detail", orderId] as const,
};

export const productsQuery = (api: ApiClient, tenantId: string) =>
  queryOptions({
    queryKey: queryKeys.products(tenantId),
    queryFn: ({ signal }) => api.getProducts(tenantId, signal),
    staleTime: 5 * 60_000, // the catalog changes a few times a day: 5 minutes is fine
  });

export const ordersQuery = (api: ApiClient, tenantId: string) =>
  queryOptions({
    queryKey: queryKeys.orders(tenantId),
    queryFn: ({ signal }) => api.getOrders(tenantId, signal),
    staleTime: 10_000, // orders change all day; our own writes invalidate at once
  });

// No text: exactly the orders entry, so the Saving... row of usePlaceOrder shows here.
export const orderSearchQuery = (api: ApiClient, tenantId: string, text: string) =>
  queryOptions({
    queryKey:
      text === "" ? queryKeys.orders(tenantId) : queryKeys.orderSearch(tenantId, text),
    queryFn: ({ signal }) =>
      text === ""
        ? api.getOrders(tenantId, signal)
        : api.searchOrders(tenantId, text, signal),
    staleTime: 10_000,
  });

export const orderQuery = (api: ApiClient, tenantId: string, orderId: string) =>
  queryOptions({
    queryKey: queryKeys.order(tenantId, orderId),
    queryFn: ({ signal }) => api.getOrder(tenantId, orderId, signal),
    staleTime: 10_000,
  });

export function useProducts() {
  const api = useApi();
  const { id } = useTenant();
  return useQuery(productsQuery(api, id));
}

export function useOrders() {
  const api = useApi();
  const { id } = useTenant();
  return useQuery(ordersQuery(api, id));
}

// Suspense versions: they suspend until data is cached, and throw errors to the
// nearest error boundary, so `data` is always defined (Section 2.7.3).
export function useOrderSearch(text: string) {
  const api = useApi();
  const { id } = useTenant();
  return useSuspenseQuery(orderSearchQuery(api, id, text));
}

export function useOrder(orderId: string) {
  const api = useApi();
  const { id } = useTenant();
  return useSuspenseQuery(orderQuery(api, id, orderId));
}

// The cart's own total travels only to the optimistic row; the server computes its own.
export type PlaceOrderVariables = OrderInput & { readonly estimatedTotal: Money };

const utcToday = () => new Date().toISOString().slice(0, 10);

export function usePlaceOrder() {
  const api = useApi();
  const { id: tenantId } = useTenant();
  const queryClient = useQueryClient();
  const { queryKey } = ordersQuery(api, tenantId);
  return useMutation({
    mutationFn: ({ lines, customer, email, note }: PlaceOrderVariables) =>
      api.placeOrder(tenantId, { lines, customer, email, note }),
    // retry stays at its default for mutations, 0: a blind retry can place it twice.
    onMutate: async ({ customer, estimatedTotal }) => {
      await queryClient.cancelQueries({ queryKey }); // a refetch must not erase the row
      const previous = queryClient.getQueryData(queryKey);
      const saving: Order = {
        id: `saving-${crypto.randomUUID()}`, // a key only; the server assigns the id
        customer, // as typed; the server's answer replaces this row
        placedAt: utcToday(),
        status: "pending",
        total: estimatedTotal,
        optimistic: true,
      };
      queryClient.setQueryData(queryKey, (old) => (old ? [...old, saving] : old));
      return { previous };
    },
    onError: (_error, _variables, snapshot) => {
      queryClient.setQueryData(queryKey, snapshot?.previous); // roll back
    },
    // Returned, so the mutation stays pending until the server's list is in the cache.
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
