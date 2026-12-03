// file: examples/1.9/proxy-read-bench.mts
import { measure } from "./measure.mts";

interface Price {
  readonly unitMinor: number;
}

const plain: Price = { unitMinor: 250 };
// A Proxy with a get trap (Section 1.3.7): every read calls the handler.
const proxied: Price = new Proxy(plain, {
  get: (target, key, receiver) => Reflect.get(target, key, receiver),
});

function readMany(price: Price): number {
  let sum = 0;
  for (let i = 0; i < 1_000_000; i += 1) sum += price.unitMinor;
  return sum;
}

const options = { warmup: 20, samples: 15 };
const plainMs = measure(() => readMany(plain), options);
const proxyMs = measure(() => readMany(proxied), options);

console.log("Proxy read at least 10x slower:", proxyMs >= 10 * plainMs);
if (process.argv.includes("--times")) {
  console.log(`plain: ${plainMs.toFixed(3)} ms, proxy: ${proxyMs.toFixed(3)} ms`);
}
