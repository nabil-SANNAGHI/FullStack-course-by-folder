// file: examples/5.1/solutions/ex-drain/drain-test.mts
// Solution of exercise 6 (Sections 5.1.12, 4.11.3, 4.11.6). The two requests are
// written to one socket, so /later is not idle when drain closes idle connections, and
// it reaches withProbes after the service is draining.
import express from "express";
import { once } from "node:events";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { connect } from "node:net";
import type { AddressInfo } from "node:net";
import {
  createHealth,
  type Health,
  withProbes,
} from "../../../../acme-orders/server/src/http/probes.mts";

export type Drain = (server: Server, health: Health) => Promise<unknown>;

const get = (path: string): string => `GET ${path} HTTP/1.1\r\nhost: test\r\n\r\n`;

export async function provesDrain(drain: Drain): Promise<boolean> {
  const started = Promise.withResolvers<void>();
  const app = express();
  app.get("/slow", (_req, res) => {
    started.resolve();
    setTimeout(() => res.json({ done: true }), 200);
  });
  app.get("/later", (_req, res) => {
    res.json({ later: true });
  });
  const health = createHealth();
  health.markReady();
  const server = createServer(app);
  withProbes(server, health);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const socket = connect((server.address() as AddressInfo).port, "127.0.0.1");
  let text = "";
  const bothAnswers = Promise.withResolvers<void>();
  socket.on("data", (chunk) => {
    text += chunk.toString();
    if (text.split("HTTP/1.1 200").length === 3 && text.endsWith("}")) {
      bothAnswers.resolve();
    }
  });
  socket.on("close", () => bothAnswers.resolve());
  socket.on("error", () => bothAnswers.resolve());
  const bound = setTimeout(() => bothAnswers.resolve(), 5_000);
  try {
    socket.write(get("/slow"));
    await started.promise;
    void drain(server, health).catch(() => undefined);
    socket.write(get("/later"));
    await bothAnswers.promise;
    const [first = "", second = ""] = text.split("HTTP/1.1 ").slice(1);
    return first.startsWith("200") && first.endsWith("{\"done\":true}") &&
      second.startsWith("200") && second.endsWith("{\"later\":true}") &&
      /^connection: close\r$/im.test(second);
  } finally {
    clearTimeout(bound);
    socket.destroy();
    server.closeAllConnections();
    server.close();
  }
}
