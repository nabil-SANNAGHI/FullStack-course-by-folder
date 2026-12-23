// file: examples/4.11/solutions/ex-drainz/drainz.mts
// Solution of exercise 6 (Section 4.11.3): GET /drainz in front of the listeners the
// server already has, answering the count server.getConnections gives.
import type { RequestListener, Server } from "node:http";

export function withDrainz(server: Server): void {
  const original = server.listeners("request") as RequestListener[];
  server.removeAllListeners("request");
  server.on("request", (req, res) => {
    let pathname = "";
    try {
      pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    } catch {
      // a bad target is for the other listeners to answer
    }
    if (pathname !== "/drainz") {
      for (const listener of original) listener.call(server, req, res);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD" });
      res.end();
      return;
    }
    server.getConnections((error, open) => {
      const text = JSON.stringify(error === null ? { open } : { error: "unavailable" });
      res.writeHead(error === null ? 200 : 500, {
        "content-type": "application/json",
        "content-length": Buffer.byteLength(text),
        "cache-control": "no-store",
      });
      res.end(text);
    });
  });
}
