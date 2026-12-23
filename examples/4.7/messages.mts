// file: examples/4.7/messages.mts
// What the listener receives, and what three responses look like on the wire.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { Duplex, Readable, Writable } from "node:stream";

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost"); // req.url is not a URL
  if (url.pathname === "/orders") {
    console.log("req Readable:", req instanceof Readable);
    console.log("res Writable:", res instanceof Writable);
    console.log("res OutgoingMessage:", res instanceof http.OutgoingMessage);
    console.log("one socket:", req.socket === res.socket, req.socket instanceof Duplex);
    console.log(req.method, JSON.stringify(req.url), "HTTP", req.httpVersion);
    console.log("pathname", url.pathname, "tenant", url.searchParams.get("tenant"));
    console.log("x-tenant:", JSON.stringify(req.headers["x-tenant"]));
    console.log("raw:", req.rawHeaders.filter((h) => /^x-tenant$/i.test(h)));
    console.log("before: status", res.statusCode, "headersSent", res.headersSent);
    res.statusCode = 201;
    res.end('{"ok":true}'); // no write before end: the length is known
    console.log("after end: headersSent", res.headersSent);
  } else if (url.pathname === "/chunked") {
    res.write("a"); // the first write sends the headers
    res.write("b");
    res.end("c");
  } else if (url.pathname === "/late") {
    res.write("x");
    try {
      res.setHeader("x-late", "1"); // too late: the headers are gone
    } catch (err) {
      console.log("setHeader after write:", (err as NodeJS.ErrnoException).code);
    }
    res.end();
  } else {
    res.end(Object.keys(req.headers).join(" ")); // names only
  }
});

async function raw(path: string, extra = ""): Promise<string> {
  const port = (server.address() as AddressInfo).port;
  const socket = net.connect(port, "127.0.0.1");
  const timer = setTimeout(() => socket.destroy(), 5000).unref(); // never hang
  socket.write(`GET ${path} HTTP/1.1\r\nHost: x\r\n${extra}Connection: close\r\n\r\n`);
  let text = "";
  for await (const chunk of socket) text += chunk.toString("latin1");
  clearTimeout(timer);
  return text
    .replace(/Date: [^\r]*/, "Date: <date>")
    .replaceAll("\r\n", "\\r\\n\n")
    .trimEnd();
}

server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
try {
  console.log("== listener facts");
  console.log(await raw("/orders?tenant=t1", "X-Tenant: a\r\nx-tenant: b\r\n"));
  console.log("== chunked");
  console.log(await raw("/chunked"));
  console.log("== late header");
  console.log(await raw("/late"));
  console.log("== fetch sends");
  const port = (server.address() as AddressInfo).port;
  const reply = await fetch(`http://127.0.0.1:${port}/names`, {
    signal: AbortSignal.timeout(5000),
  });
  console.log(await reply.text());
} finally {
  server.closeAllConnections();
  server.close();
}
