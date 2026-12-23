// file: examples/4.11/solutions/ex-heap/heap-flag.mts
// Solution of exercise 4 (Section 4.11.8): the limit less the non-heap memory, shared
// by the processes (the flag is per process, the limit counts them all).
export function heapFlagFor(
  limitMiB: number,
  processes: number,
  nonHeapMiB: number,
): number {
  if (!Number.isInteger(processes) || processes < 1) {
    throw new RangeError("processes must be a positive whole number");
  }
  for (const value of [limitMiB, nonHeapMiB]) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError("bad memory size");
  }
  const flag = Math.floor((limitMiB - nonHeapMiB) / processes);
  if (flag < 1) throw new RangeError("nothing is left for the heap");
  return flag;
}
