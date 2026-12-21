// file: examples/4.5/readfile.mts
// A file as a stream: chunks, three line readers, CRLF, a split character, a copy.
// Modes: chunks (default), crlf, split.
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, open, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { StringDecoder } from "node:string_decoder";

const mode = process.argv[2] ?? "chunks";
const MAX_LINE_CHARS = 1024;

// The stage of Section 4.4.6: bytes in, one string per line out.
function lines(): Transform {
  const decoder = new StringDecoder("utf8");
  let held = "";
  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      held += decoder.write(chunk);
      const parts = held.split("\n");
      held = parts.pop() ?? "";
      if (held.length > MAX_LINE_CHARS || parts.some((p) => p.length > MAX_LINE_CHARS)) {
        callback(new Error(`line longer than ${MAX_LINE_CHARS}`));
        return;
      }
      for (const part of parts) this.push(part);
      callback();
    },
    flush(callback) {
      held += decoder.end();
      if (held !== "") this.push(held);
      callback();
    },
  });
}

async function viaStage(file: string): Promise<string[]> {
  const out: string[] = [];
  await pipeline(createReadStream(file), lines(), async (rows: AsyncIterable<string>) => {
    for await (const row of rows) out.push(row);
  });
  return out;
}

async function viaReadline(file: string): Promise<string[]> {
  const input = createReadStream(file);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const out: string[] = [];
  for await (const line of rl) out.push(line);
  return out;
}

async function viaHandle(file: string): Promise<string[]> {
  await using fh = await open(file);
  const out: string[] = [];
  for await (const line of fh.readLines()) out.push(line);
  return out;
}

function report(name: string, rows: string[]): void {
  const bad = rows.filter((row) => {
    try { JSON.parse(row); return false; } catch { return true; }
  }).length;
  const tails = rows.filter((row) => row.endsWith("\r")).length;
  console.log(`${name}: ${rows.length} lines, ${bad} unparsable, ${tails} end in \\r`);
}

const dir = await mkdtemp(path.join(os.tmpdir(), "readfile-"));
try {
  const file = path.join(dir, "orders.ndjson");
  const eol = mode === "crlf" ? "\r\n" : "\n";
  let text = "";
  if (mode === "split") {
    // 655 lines of 100 bytes, then a line whose euro sign starts at byte 65,535.
    const pad = (n: number) => `{"pad":"${"y".repeat(n - 11)}"}\n`;
    while (text.length + 100 <= 65_526) text += pad(100);
    text += pad(65_526 - text.length) + '{"note":"€"}\n{"id":2}\n';
  } else {
    for (let i = 0; i < 4_000; i++) {
      const note = i % 3 === 0 ? "café €" : "plain";
      text += JSON.stringify({ ref: `A-${i}`, qty: i % 9 + 1, note }) + eol;
    }
  }
  await writeFile(file, text);
  console.log(`mode ${mode}: ${(await stat(file)).size} bytes`);

  const chunks: Buffer[] = [];
  const reader = createReadStream(file);
  for await (const chunk of reader) chunks.push(chunk as Buffer);
  console.log(`highWaterMark ${reader.readableHighWaterMark}, chunks`,
    chunks.map((c) => c.length));
  if (mode === "split") {
    console.log("last byte of chunk 1:", chunks[0]?.at(-1)?.toString(16));
    const naive = chunks.map((c) => c.toString()).join("");
    console.log("U+FFFD after chunk.toString():", naive.split("\uFFFD").length - 1);
  }

  const viaSt = await viaStage(file);
  report("stage", viaSt);
  const viaRl = await viaReadline(file);
  report("readline", viaRl);
  report("readLines", await viaHandle(file));
  if (mode === "split") {
    const euro = '{"note":"€"}';
    console.log("euro intact: stage", viaSt.includes(euro),
      "readline", viaRl.includes(euro));
  }
  if (mode === "crlf") {
    console.log("stage tail", JSON.stringify(viaSt[0]?.slice(-4)),
      "readline tail", JSON.stringify(viaRl[0]?.slice(-4)));
  }

  if (mode === "chunks") {
    const copy = path.join(dir, "copy.ndjson");
    const sink = createWriteStream(copy, { flush: true });
    await pipeline(createReadStream(file), sink);
    console.log(`copy: ${(await stat(copy)).size} bytes, write mark`,
      sink.writableHighWaterMark, `destroyed ${sink.destroyed}, closed ${sink.closed}`);
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
