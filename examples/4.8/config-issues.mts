// file: examples/4.8/config-issues.mts
// What a failed parse holds: a rule and a path per issue, never the value.
import * as z from "zod";
import { configSchema, loadConfig } from "./config-schema.mts";

const token = "x".repeat(24);
const bad = { PORT: "99999", LOG_LEVEL: "verbose", API_TOKEN: "hunter2" };
const result = configSchema.safeParse(bad);
if (!result.success) {
  for (const issue of result.error.issues) {
    console.log(issue.path.join("."), "|", issue.code, "|", issue.message);
  }
  console.log(z.prettifyError(result.error));
}

const good = { DATABASE_URL: "postgres://db/acme", API_TOKEN: token };
const config = loadConfig(good);
console.log(config.PORT, typeof config.PORT, config.LOG_LEVEL, config.TRACE);
console.log("frozen", Object.isFrozen(config));
for (const [name, value] of [["empty", ""], ["blank", " "], ["words", "80a"]]) {
  const attempt = configSchema.shape.PORT.safeParse(value);
  console.log("PORT", name, attempt.success);
}
console.log("TRACE yes", configSchema.shape.TRACE.parse("yes"));
console.log("extra", Object.keys(loadConfig({ ...good, PATH: "/bin" })).length);
