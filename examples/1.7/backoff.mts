// file: examples/1.7/backoff.mts
import { backoffDelay, jittered } from "./retry-page.mts";

const retries = [1, 2, 3, 4, 5];
const delays = retries.map((n) => backoffDelay(n, 100, 1000)); // base 100, cap 1000
console.log("no jitter: ", delays.join(" "));
console.log("random 0.5:", delays.map((ms) => jittered(ms, () => 0.5)).join(" "));
console.log("random 0:  ", delays.map((ms) => jittered(ms, () => 0)).join(" "));
