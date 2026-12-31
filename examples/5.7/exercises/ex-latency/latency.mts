// file: examples/5.7/exercises/ex-latency/latency.mts
// Exercise: a fourth adapter, a latency wrapper (Section 5.7.6).
import type {
  OrderRepository,
} from "../../../../acme-orders/api-nest/src/data/order-repository.mts";

// 1. Return an OrderRepository that does what `inner` does, but every call takes at
//    least `ms` milliseconds first. Wrap the fake with it and the contract suite (the
//    live acme-orders/api-nest/test/order-repository.suite.mts) must still pass.
//    Mind `exportLines`: it returns a stream at once; the delay belongs to the read.
export function withLatency(inner: OrderRepository, ms: number): OrderRepository {
  void ms;
  return inner;
}
