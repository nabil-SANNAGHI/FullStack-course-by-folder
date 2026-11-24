// file: examples/2.6/solutions/ex-retry-button.tsx
import { useQuery } from "@tanstack/react-query";
import type { FakeApi } from "../fake-api.ts";

export function ProductList({ api }: { api: FakeApi }) {
  const products = useQuery({
    queryKey: ["tenants", "acme-us", "products"],
    queryFn: ({ signal }) => api.getProducts("acme-us", signal),
  });
  if (products.isPending) return <p>Loading products</p>;
  if (products.isError) {
    return (
      <div role="alert">
        <p>Could not load products: {products.error.message}</p>
        <button onClick={() => void products.refetch()}>Retry</button>
      </div>
    );
  }
  return <p>{products.data.length} products</p>;
}
