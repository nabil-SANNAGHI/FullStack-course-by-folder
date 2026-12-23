// file: examples/4.8/config-failfast.mts
// The top of a server: load once; on a bad value print names only and exit 2.
import { ConfigError, loadConfig } from "./config-schema.mts";

try {
  const config = loadConfig(process.env);
  console.log("listening on", config.PORT);
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
