// file: examples/4.8/clinic.mts
// Two clinic cases. Usage: node clinic.mts <coerce-broken|coerce-fixed|json-broken|
// json-fixed>. The coerce cases start a real server on the port the config gave.
import { createServer } from "node:http";
import * as z from "zod";
import { loadConfig } from "../../acme-orders/server/src/config.mts";
import { createLogger } from "./log.mts";

const env = { PORT: "", API_TOKEN: "x".repeat(24) }; // `PORT=` in a .env file

function coerceBroken(): number {
  const broken = z.object({ PORT: z.coerce.number().default(3671) });
  return broken.parse(env).PORT;
}

function coerceFixed(): number {
  try {
    return loadConfig(env).PORT;
  } catch (error) {
    console.log(error instanceof Error ? error.message : "unknown");
    return process.exit(2);
  }
}

const failure = new Error("put", { cause: new Error("no space") });

function jsonBroken(): void {
  console.log(JSON.stringify({ level: "error", msg: "request failed", err: failure }));
}

function jsonFixed(): void {
  // print from "err" on, so the line fits the page (the time field is left out)
  const sink = (line: string): void => console.log(line.slice(line.indexOf('"err"')));
  const clock = () => new Date("2026-12-22T09:00:00.000Z");
  createLogger({ sink, clock }).error("request failed", { err: failure });
}

const mode = process.argv[2] ?? "coerce-broken";
if (mode.startsWith("coerce")) {
  const port = mode === "coerce-broken" ? coerceBroken() : coerceFixed();
  if (mode === "coerce-broken") console.log("config says PORT", port);
  const server = createServer((_req, res) => res.end("ok"));
  server.listen(port, "127.0.0.1", () => {
    const actual = (server.address() as { port: number }).port;
    console.log("listening on 3671:", actual === 3671, "| a random port:", actual !== 0);
    server.close();
  });
} else if (mode === "json-broken") jsonBroken();
else jsonFixed();
