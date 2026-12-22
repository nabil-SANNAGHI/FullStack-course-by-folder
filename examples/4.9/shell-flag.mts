// file: examples/4.9/shell-flag.mts
// execFile with shell: true and an args array: DEP0190 prints a warning (stderr),
// and the array is joined into one string, so the injection works again.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const { stdout } = await promisify(execFile)(
  "echo", ["a; echo INJECTED"], { shell: true });
console.log("execFile with shell: true:", JSON.stringify(stdout));
