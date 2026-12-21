// file: examples/4.7/net-basics.mts
// A TCP echo server on a free port, a client, and the two errors you meet first.
import { once } from "node:events";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { Duplex } from "node:stream";

const wait = () => ({ signal: AbortSignal.timeout(5000) }); // bounded waits
const show = (label: string, err: unknown, port: number) => {
  const e = err as NodeJS.ErrnoException & { address?: string; port?: number };
  console.log(label, e.code, "syscall", e.syscall);
  console.log(" message:", e.message.replaceAll(String(port), "PORT"));
  if (e.address) console.log(" address", e.address, "port is ours:", e.port === port);
};

const echo = net.createServer((socket) => {
  socket.on("error", () => {}); // a peer that vanishes must not crash the demo
  socket.on("data", (chunk) => socket.end(chunk)); // send it back, then close
});
echo.listen(0, "127.0.0.1"); // port 0: the operating system picks a free port
await once(echo, "listening", wait()); // 'listening' is emitted after listen
const info = echo.address() as AddressInfo;
const port = info.port;
console.log("address", info.address, info.family, "port above 0:", port > 0);

const client = net.connect(port, "127.0.0.1");
console.log("client is a Duplex:", client instanceof Duplex);
client.write("hello");
let echoed = "";
for await (const chunk of client) echoed += chunk.toString("utf8");
console.log("echoed", echoed);

const second = net.createServer(); // a second server on the same port
const inUse = once(second, "error", wait()); // attached before listen
second.listen(port, "127.0.0.1");
const [listenError] = await inUse; // waiting FOR 'error' resolves, see text
show("listen:", listenError, port);

echo.close();
await once(echo, "close", wait());
console.log("address after close:", echo.address());
const refused = net.connect(port, "127.0.0.1"); // nobody listens there now
try {
  await once(refused, "connect", wait());
} catch (err) {
  show("connect:", err, port);
}
