// file: examples/2.6/broken/data-undefined.tsx
// Does not compile on purpose: data is Order[] | undefined until the query succeeds.
import { useQuery } from "@tanstack/react-query";
import { createFakeApi } from "../fake-api.ts";

const api = createFakeApi();

export function OrderCount() {
  const { data } = useQuery({
    queryKey: ["tenants", "acme-us", "orders"],
    queryFn: ({ signal }) => api.getOrders("acme-us", signal),
  });
  return <p>{data.length} orders</p>;
}
