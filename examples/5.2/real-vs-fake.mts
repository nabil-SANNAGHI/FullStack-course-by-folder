// file: examples/5.2/real-vs-fake.mts
// The same requests go to createApp over the fake (memory) and over a file repository
// in a temporary folder; the answers (status and body) are compared.
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "./compose/create-app.mts";
import { fileRepository, memoryRepository } from "./compose/repository.mts";

const calls: [string, string, string | undefined][] = [
  ["POST", "/orders", '{"ref":"PO-1","qty":2}'],
  ["POST", "/orders", '{"ref":"PO-2","qty":500}'],
  ["GET", "/orders/PO-1", undefined],
  ["GET", "/orders/PO-2", undefined],
];

async function answers(server: Server): Promise<string[]> {
  const { port } = server.address() as AddressInfo;
  const lines: string[] = [];
  for (const [method, path, body] of calls) {
    const init: RequestInit = body === undefined
      ? { method }
      : { method, body, headers: { "content-type": "application/json" } };
    const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
    lines.push(`${res.status} ${await res.text()}`);
  }
  return lines;
}

const dir = mkdtempSync(join(tmpdir(), "real-vs-fake-"));
const fake = createApp({ repository: memoryRepository() }).listen(0, "127.0.0.1");
const real = createApp({ repository: fileRepository(join(dir, "orders.json")) })
  .listen(0, "127.0.0.1");
await Promise.all([once(fake, "listening"), once(real, "listening")]);
try {
  const [before, after] = [await answers(fake), await answers(real)];
  let same = 0;
  for (const [i, [method, path]] of calls.entries()) {
    const equal = before[i] === after[i];
    if (equal) same++;
    console.log(`${`${method} ${path}`.padEnd(16)} ${equal ? "same" : "DIFFERENT"}`);
    console.log(`  ${before[i]}`);
  }
  console.log(`identical answers: ${same} of ${calls.length}`);
} finally {
  fake.close();
  real.close();
  await Promise.all([once(fake, "close"), once(real, "close")]);
  rmSync(dir, { recursive: true, force: true });
}
