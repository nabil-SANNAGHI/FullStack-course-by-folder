// file: examples/1.8/broken/assign-import.mts
import { count, increment } from "../counter.mts";

// Bug: a test "resets" the counter by assigning the imported binding.
function resetCounter(): void {
  count = 0;
}

increment();
try {
  resetCounter();
} catch (error: unknown) {
  console.log(String(error));
}
console.log("count is still", count);
