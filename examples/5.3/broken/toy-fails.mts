// file: examples/5.3/broken/toy-fails.mts
// What the toy cannot do: a missing registration and a cycle both fail at run time.
import { Container } from "../toy/container.mts";
import type { Token } from "../toy/container.mts";
import { Billing, Ledger, Prices } from "../toy/parts.mts";

const container = new Container();
container.register(Billing, Billing);
container.register(Ledger, Ledger);
container.register(Prices, Prices); // Clock is never registered
try {
  container.resolve(Billing);
} catch (error) {
  console.log((error as Error).message);
}

class A {
  static inject: readonly Token<unknown>[] = [];
}
class B {
  static inject: readonly Token<unknown>[] = [A];
}
A.inject = [B];
const loop = new Container();
loop.register(A, A);
loop.register(B, B);
try {
  loop.resolve(A);
} catch (error) {
  console.log((error as Error).message);
}
