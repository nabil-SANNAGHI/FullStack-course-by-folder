// file: examples/1.7/solutions/ex-swallowed-error-demo.mts
// Runs the solution with the starter's two inputs.
import { loadTenantSettings } from "./ex-swallowed-error.mts";

const malformed = '{"currency": "USD",'; // the closing brace is missing
const valid = '{"currency": "USD", "tax": {"rate": 0.07}}';

for (const json of [malformed, valid]) {
  try {
    console.log("settings:", loadTenantSettings(json));
  } catch (error: unknown) {
    console.log(String(error));
    if (error instanceof Error && error.cause instanceof Error) {
      console.log(`  cause: ${error.cause.name}`); // its message is a long line
    }
  }
}
