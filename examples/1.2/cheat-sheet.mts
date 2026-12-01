// file: examples/1.2/cheat-sheet.mts
// Chapter 1.2 on one page. Run: node examples/1.2/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

// 1. Functions are values (first-class): store them, pass them, return them.
//    A higher-order function takes or returns a function; the function passed in
//    is a callback. Pass the function (addShipping), never its result.
type AmountStep = (amountMinor: number) => number;
const addShipping: AmountStep = (amountMinor) => amountMinor + 499;
const makeAdder = (extra: number): AmountStep => (n) => n + extra; // returns one
console.log("values:", [1000, 2500].map(addShipping), makeAdder(1)(5));

// 2. A regular function's this is decided per call, in this order:
//    new f() > explicit (call, apply, bind) > implicit (obj.f()) > default
//    (a plain call: undefined in modules). bind once; a bound function ignores
//    later bind and call.
function describe(this: { name: string }): string {
  return `I am ${this.name}`;
}
const mug = { name: "Mug", describe };
const tea = { name: "Tea" };
console.log("implicit:", mug.describe());
console.log("explicit:", describe.call(tea), describe.apply(mug, []));
const boundToTea = describe.bind(tea);
console.log("bind once:", boundToTea.call(mug), boundToTea.bind(mug)());
try {
  console.log(["x"].map(mug.describe)); // passed as a callback: object lost
} catch (error) {
  console.log("lost this:", String(error));
}

// 3. Arrows have no this of their own: they borrow it from where they are written.
//    Use them for callbacks inside methods, not as object methods.
const counter = {
  count: 0,
  start() {
    [1, 2].forEach(() => {
      this.count += 1; // this is counter, borrowed from start()
    });
    return this.count;
  },
};
console.log("arrow this:", counter.start());

// 4. Pure: the result depends only on the arguments, and no side effects.
//    Keep calculations pure; read the clock (and log) at the edge, pass it in.
function isActive(endsAtMs: number, nowMs: number): boolean {
  return nowMs < endsAtMs; // no Date.now() inside: the caller passes the time
}
const nowMs = Date.now(); // the edge: the one impure read
console.log("pure:", isActive(1000, 999), isActive(1000, 1000), nowMs > 0);

// 5. pipe runs steps left to right; compose right to left. Order matters.
function pipe(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) => steps.reduce((value, step) => step(value), amountMinor);
}
function compose(...steps: readonly AmountStep[]): AmountStep {
  return (amountMinor) =>
    steps.reduceRight((value, step) => step(value), amountMinor);
}
const double: AmountStep = (n) => n * 2;
const addOne: AmountStep = (n) => n + 1;
console.log("pipe vs compose:", pipe(double, addOne)(5), compose(double, addOne)(5));

// 6. Currying: one argument per call. Partial application: fix some arguments
//    now (closure or bind) and pass the rest later in one call.
const amountOff = (offMinor: number) => (fromMinor: number) => (amountMinor: number) =>
  amountMinor >= fromMinor ? amountMinor - offMinor : amountMinor;
function shippingFee(feeMinor: number, freeFromMinor: number, amount: number): number {
  return amount >= freeFromMinor ? amount : amount + feeMinor;
}
const standardShipping = shippingFee.bind(null, 499, 7500); // fixes two arguments
console.log("curried:", amountOff(500)(5000)(6000), "partial:", standardShipping(6000));

// 7. Debounce waits for quiet and runs the last call; throttle runs at most once
//    per interval and drops the calls in between. Create the wrapper once.
function debounce(fn: (query: string) => void, waitMs: number) {
  let timer: NodeJS.Timeout | undefined; // shared by every call of the wrapper
  return (query: string): void => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(query), waitMs);
  };
}
function throttle(fn: (value: number) => void, intervalMs: number) {
  let lastRunMs = -Infinity;
  return (value: number): void => {
    const now = Date.now();
    if (now - lastRunMs < intervalMs) {
      return; // too soon: dropped
    }
    lastRunMs = now;
    fn(value);
  };
}
const search = debounce((query) => console.log("debounce ran:", query), 50);
const scroll = throttle((step) => console.log("throttle ran:", step), 100);
for (const query of ["m", "mu", "mug"]) {
  search(query); // three calls in a burst: only the last one runs, 50 ms later
}
for (const step of [0, 1, 2, 3, 4]) {
  scroll(step); // five calls within one interval: only the first one runs
}
