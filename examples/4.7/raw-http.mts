// file: examples/4.7/raw-http.mts
// HTTP is text on a byte stream: a handwritten request on a plain socket.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";

const server = http.createServer((req, res) => {
  res.end(`hi ${req.method} ${req.url}`);
});
server.listen(0, "127.0.0.1");
try {
  await once(server, "listening", { signal: AbortSignal.timeout(5000) });
  const socket = net.connect((server.address() as AddressInfo).port, "127.0.0.1");
  const timer = setTimeout(() => socket.destroy(), 5000).unref(); // never hang
  socket.write("GET /orders?tenant=t1 HTTP/1.1\r\n");
  socket.write("Host: x\r\nConnection: close\r\n\r\n");
  let text = "";
  for await (const chunk of socket) text += chunk.toString("latin1");
  clearTimeout(timer);
  console.log(
    text
      .replace(/Date: [^\r]*/, "Date: <date>")
      .replaceAll("\r\n", "\\r\\n\n"), // show each line ending
  );
} finally {
  server.closeAllConnections();
  server.close();
}
