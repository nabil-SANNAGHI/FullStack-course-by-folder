// file: examples/2.7/solutions/ex-deferred-search.tsx
import { Suspense, useDeferredValue, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { FakeApi } from "../fake-api.ts";

function Results({ api, text }: { api: FakeApi; text: string }) {
  const { data } = useSuspenseQuery({
    queryKey: ["tenants", "acme-us", "orders", "search", text], // a new key suspends
    queryFn: ({ signal }) => api.searchOrders("acme-us", text, signal),
  });
  return <ul>{data.map((o) => <li key={o.id}>{o.id} {o.customer}</li>)}</ul>;
}

export function OrderSearch({ api }: { api: FakeApi }) {
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text); // lags while the new results load
  const isStale = text !== deferred;
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <section style={{ opacity: isStale ? 0.5 : 1 }}>
        {isStale && <i>Updating...</i>}
        <Suspense fallback={<i>loading</i>}>
          <Results api={api} text={deferred} />
        </Suspense>
      </section>
    </>
  );
}
