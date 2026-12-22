// file: examples/4.8/clinic.mts
// Two clinic cases. Usage: node clinic.mts <coerce-broken|coerce-fixed|json-broken|
// json-fixed>. The coerce cases start a real server on the port the config gave.
import { createServer } from "node:http";
import * as z from "zod";
import { loadConfig } from "../../acme-orders/server/src/config.mts";
import { createLogger } from "./log.mts";

const mode = process.argv[2] ?? "coerce-broken";
const env = { PORT: "", API_TOKEN: "x".repeat(24) }; // `PORT=` in a .env file

if (mode.startsWith("coerce")) {
  let port: number;
  if (mode === "coerce-broken") {
    const broken = z.object({ PORT: z.coerce.number().default(3671) });
    port = broken.parse(env).PORT;
    console.log("config says PORT", port);
  } else {
    try {
      port = loadConfig(env).PORT;
    } catch (error) {
      console.log(error instanceof Error ? error.message : "unknown");
      process.exit(2);
    }
  }
  const server = createServer((_req, res) => res.end("ok"));
  server.listen(port, "127.0.0.1", () => {
    const actual = (server.address() as { port: number }).port;
    console.log("listening on 3671:", actual === 3671, "| a random port:", actual !== 0);
    server.close();
  });
} else {
  const failure = new Error("put", { cause: new Error("no space") });
  if (mode === "json-broken") {
    console.log(JSON.stringify({ level: "error", msg: "request failed", err: failure }));
  } else {
    // print from "err" on, so the line fits the page (the time field is left out)
    const sink = (line: string): void => console.log(line.slice(line.indexOf('"err"')));
    const clock = () => new Date("2026-12-22T09:00:00.000Z");
    createLogger({ sink, clock }).error("request failed", { err: failure });
  }
}
