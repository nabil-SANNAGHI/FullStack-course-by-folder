// file: examples/4.10/weakmap-ok.mts
// The safe use of a weak collection: a value whose life should equal its key's. The
// WeakMap is keyed by the request object, so each entry goes with its request. A Map
// keyed the same way keeps every request. v8.queryObjects collects before it counts.
// Usage: env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \
//          examples/4.10/weakmap-ok.mts
import { queryObjects } from "node:v8";

class Request {
  readonly id: number;
  constructor(id: number) {
    this.id = id;
  }
}

const weak = new WeakMap<Request, number>();
const strong = new Map<Request, number>();

type Table = WeakMap<Request, number> | Map<Request, number>;

function handle(id: number, table: Table): void {
  table.set(new Request(id), Date.now());
}

for (let id = 0; id < 2_000; id++) handle(id, weak);
const live = (): number => queryObjects(Request, { format: "count" });
console.log("Request objects kept by the WeakMap:", live());
for (let id = 0; id < 2_000; id++) handle(id, strong);
console.log("Request objects kept by the Map:    ", live());
console.log("the WeakMap is still in use:", weak instanceof WeakMap, strong.size);
