// file: examples/3.11/deploy-app/variants/secrets/fail/instrumentation.ts
import { readEnv } from "./src/config/env";

// Next.js calls register() once, when a server instance starts.
export function register(): void {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    readEnv(process.env);
    console.log("register: environment ok");
  }
}
