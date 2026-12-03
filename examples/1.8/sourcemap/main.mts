// file: examples/1.8/sourcemap/main.mts
// Prints the error and the first stack frame: where the error was created.
import { parseCents } from "./money.mts";

try {
  parseCents("12,50"); // a comma instead of a dot
} catch (error) {
  if (error instanceof Error) {
    const frames = (error.stack ?? "").split("\n");
    console.log(String(error));
    console.log(frames[1]);
  }
}
