// file: examples/1.11/exercises/ex-result-helpers/helpers-demo.mts
import { err, map, ok } from "./helpers.mts";
import type { Result } from "./helpers.mts";

function half(n: number): Result<number, string> {
  return n % 2 === 0 ? ok(n / 2) : err(`${n} is odd`);
}

console.log(map(half(4), (n) => n * 10));
console.log(map(half(3), (n) => n * 10));
