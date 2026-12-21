// file: examples/4.7/connection-errors.mts
// The error codes a client sees: closed port, reset socket, unknown host.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

type Failure = Error & { code?: string; syscall?: string; cause?: Failure };
const limit = () => AbortSignal.timeout(5000);

async function show(label: string, url: string) {
  const viaFetch = await fetch(url, { signal: limit() }).then(
    () => "no error",
    (err: Failure) => `${err.message} <- ${err.cause?.code}`,
  );
  const viaGet = await new Promise<string>((resolve) => {
    http.get(url, { agent: false, signal: limit() }, (res) => res.resume())
      .on("error", (err: Failure) => resolve(`${err.code} ${err.message}`));
  });
  console.log(`${label}\n  fetch: ${viaFetch}\n  http.get: ${viaGet}`);
}

const server = http.createServer((req) => req.socket.destroy());
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: limit() });
const port = (server.address() as AddressInfo).port;
await show("reset before any answer", `http://127.0.0.1:${port}/`);
server.close();
await once(server, "close", { signal: limit() });
await show("closed port", `http://127.0.0.1:${port}/`);
await show("unknown host", "http://no-such-host.invalid/");
