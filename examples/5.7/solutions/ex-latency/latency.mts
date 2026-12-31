// file: examples/5.7/solutions/ex-latency/latency.mts
// Solution of examples/5.7/exercises/ex-latency/latency.mts.
import { setTimeout as sleep } from "node:timers/promises";
import { Readable } from "node:stream";
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";

// A call first waits, then asks `inner` (so the tenant is read after the wait, as a
// driver reads it when the query runs). The export is a stream: it is returned at
// once, and the wait happens before its first chunk.
export function withLatency(inner: OrderRepository, ms: number): OrderRepository {
  const slow = async <T,>(call: () => Promise<T>): Promise<T> => {
    await sleep(ms);
    return call();
  };
  return {
    get: (ref) => slow(() => inner.get(ref)),
    put: (order) => slow(() => inner.put(order)),
    putAll: (orders) => slow(() => inner.putAll(orders)),
    list: (afterPosition, limit) => slow(() => inner.list(afterPosition, limit)),
    exportLines: () => {
      const source = inner.exportLines(); // read now: the tenant is known now
      return Readable.from(async function* () {
        await sleep(ms);
        yield* source;
      }());
    },
  };
}
