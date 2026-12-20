// file: examples/4.1/cpu-prof/spin-short.mts (the same work, far too short to profile)
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

console.log(fib(20));
