// file: examples/4.11/exercises/ex-heap/heap-flag.mts
// Exercise 4 (Section 4.11.8): the heap flag for a container. heapFlagFor(limitMiB,
// processes, nonHeapMiB) is (limit - nonHeap) / processes, rounded down to whole MiB:
// the value for --max-old-space-size. It throws a RangeError when processes is not a
// positive whole number, when limitMiB or nonHeapMiB is negative or not finite, or when
// the result is below 1. Today it returns 0.
export function heapFlagFor(
  limitMiB: number,
  processes: number,
  nonHeapMiB: number,
): number {
  void limitMiB;
  void processes;
  void nonHeapMiB;
  return 0;
}
