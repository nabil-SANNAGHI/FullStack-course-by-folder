// file: acme-orders/api-nest/src/config/config.provider.mts
// CONFIG is the Part 04 loadConfig over the process environment, read when the
// container builds the provider. A bad variable stops compile() or create() with a
// ConfigError that names the variable and never its value (Section 4.8.3).
// Weakness: the provider reads process.env itself, so a test must override CONFIG or
// change the environment. Lab B (Section 5.3.12) passes the environment in.
import type { Provider } from "@nestjs/common";
import { loadConfig } from "../../../server/src/config.mts";
import { CONFIG } from "../tokens.mts";

export function configProvider(): Provider {
  return { provide: CONFIG, useFactory: () => loadConfig(process.env) };
}
