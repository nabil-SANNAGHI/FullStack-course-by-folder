// file: examples/5.2/same-answers.mts
// Sends the same requests to the one-file app and the layered app and compares what
// each answers (status, content type, body): the restructure must not change them.
// The content type is compared but not printed.
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fatApp } from "./fat-handler.mts";
import { layeredApp } from "./layers/app.mts";

const calls: [string, string, string | undefined, string][] = [
  ["POST", "/orders", '{"ref":"PO-1","qty":2}', "valid order"],
  ["POST", "/orders", '{"ref":"PO-2","qty":500}', "rule broken"],
  ["POST", "/orders", '{"ref":"","qty":"2"}', "bad fields"],
  ["POST", "/orders", "{", "bad JSON"],
  ["GET", "/orders/PO-1", undefined, "found"],
  ["GET", "/orders/PO-9", undefined, "missing"],
];

async function answers(server: Server): Promise<string[]> {
  const { port } = server.address() as AddressInfo;
  const lines: string[] = [];
  for (const [method, path, body] of calls) {
    const init: RequestInit = body === undefined
      ? { method }
      : { method, body, headers: { "content-type": "application/json" } };
    const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
    const type = res.headers.get("content-type");
    lines.push(`${res.status} ${await res.text()} ${type}`);
  }
  return lines;
}

const fat = fatApp().listen(0, "127.0.0.1");
const layered = layeredApp().listen(0, "127.0.0.1");
await Promise.all([once(fat, "listening"), once(layered, "listening")]);
try {
  const [before, after] = [await answers(fat), await answers(layered)];
  let same = 0;
  for (const [i, [method, path, , label]] of calls.entries()) {
    const equal = before[i] === after[i];
    if (equal) same++;
    const name = `${method} ${path}`;
    console.log(`${name.padEnd(16)} ${label.padEnd(12)}`, equal ? "same" : "DIFFERENT");
    console.log(`  ${before[i]}`.replace(" application/json; charset=utf-8", ""));
    if (!equal) console.log(`  ${after[i]}`);
  }
  console.log(`identical answers: ${same} of ${calls.length}`);
} finally {
  fat.close();
  layered.close();
  await Promise.all([once(fat, "close"), once(layered, "close")]);
}
