// file: examples/1.2/pricing-edge.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";

// Pure: no hidden inputs, no side effects.
function priceOrder(subtotalMinor: number, shippingMinor: number): number {
  return subtotalMinor + shippingMinor;
}

interface PricerDeps {
  readonly log: (message: string) => void;
}

type Price = (subtotalMinor: number, shippingMinor: number) => number;

// The edge: counting and logging happen here, in state each pricer owns.
function createPricer(deps: PricerDeps): Price {
  let pricedCount = 0; // closure state (Section 1.1.5), not module state
  return (subtotalMinor, shippingMinor) => {
    pricedCount += 1;
    deps.log(`priced order ${pricedCount}`);
    return priceOrder(subtotalMinor, shippingMinor);
  };
}

test("priceOrder needs no setup", () => {
  assert.equal(priceOrder(5000, 499), 5499);
  assert.equal(priceOrder(8000, 0), 8000);
});

test("each pricer counts and logs its own orders", () => {
  const messages: string[] = [];
  const price = createPricer({
    log: (message) => {
      messages.push(message); // a recording logger instead of the console
    },
  });
  assert.equal(price(8000, 0), 8000);
  assert.deepEqual(messages, ["priced order 1"]);
});
