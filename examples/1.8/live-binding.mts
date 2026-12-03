// file: examples/1.8/live-binding.mts
import { count, increment, reset } from "./counter.mts"; // named imports
import * as counter from "./counter.mts"; // namespace import: an object of all exports

console.log("before:", count, counter.count);
increment(); // assigns count inside counter.mts
console.log("after:", count, counter.count); // both are views of that one binding
console.log(Object.keys(counter)); // one key per export name, sorted

// Record<string, unknown> is a wider type, so tsc allows the write; the runtime refuses
const loose: Record<string, unknown> = counter;
try {
  loose["count"] = 5;
} catch (error: unknown) {
  console.log(String(error));
}

// import.meta: information about this module, created by the runtime
console.log(import.meta.url.startsWith("file:///")); // a file path as a web address
console.log(import.meta.filename.endsWith("live-binding.mts"), // absolute file path
  import.meta.dirname.endsWith("1.8")); // its folder

reset(); // importers change module state only through exported functions
console.log("after reset:", count);
