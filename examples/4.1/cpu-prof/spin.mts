// file: examples/4.1/cpu-prof/spin.mts (a CPU-bound run worth profiling)
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

console.log(fib(40));
