// file: acme-orders/web/src/api/queries.ts
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import type { Money } from "../domain/money.ts";
import type { Order } from "../orders/OrderTable.tsx";
import { useTenant } from "../tenant/TenantContext.tsx";
import { useApi } from "./ApiContext.tsx";
import type { ApiClient, OrderInput } from "./client.ts";

// Every key starts with the tenant, so one tenant's cache entry never serves another,
// and invalidating ["tenants", id] reaches everything of that tenant (Section 2.6.4).
const all = (tenantId: string) => ["tenants", tenantId] as const;
export const queryKeys = {
  all,
  products: (tenantId: string) => [...all(tenantId), "products"] as const,
  orders: (tenantId: string) => [...all(tenantId), "orders"] as const,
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

// The cart's own total travels only to the optimistic row; the server computes its own.
export type PlaceOrderVariables = OrderInput & { readonly estimatedTotal: Money };

const utcToday = () => new Date().toISOString().slice(0, 10);

export function usePlaceOrder() {
  const api = useApi();
  const { id: tenantId } = useTenant();
  const queryClient = useQueryClient();
  const { queryKey } = ordersQuery(api, tenantId);
  return useMutation({
    mutationFn: ({ lines }: PlaceOrderVariables) => api.placeOrder(tenantId, { lines }),
    // retry stays at its default for mutations, 0: a blind retry can place it twice.
    onMutate: async ({ estimatedTotal }) => {
      await queryClient.cancelQueries({ queryKey }); // a refetch must not erase the row
      const previous = queryClient.getQueryData(queryKey);
      const saving: Order = {
        id: `saving-${crypto.randomUUID()}`, // a key only; the server assigns the id
        customer: "Counter sale",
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
