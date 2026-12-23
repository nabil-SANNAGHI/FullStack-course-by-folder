// file: examples/4.7/upload-cap.mts
// A capped upload to a file: the naive route leaves a partial file, the clean one not.
import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const CAP = 1_000_000;
const dir = await mkdtemp(join(tmpdir(), "upload-"));

function cap(): Transform {
  let size = 0;
  return new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      done(size > CAP ? new RangeError("BODY_TOO_LARGE") : null, chunk);
    },
  });
}

const server = http.createServer(async (req, res) => {
  const clean = req.url === "/clean";
  const file = join(dir, clean ? "clean.bin" : "naive.bin");
  try {
    await pipeline(req, cap(), createWriteStream(file));
    res.end("saved");
  } catch {
    if (clean) await rm(file, { force: true }); // never leave the partial file
    res.writeHead(413, { Connection: "close" }).end("BODY_TOO_LARGE");
  }
});

server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

async function upload(route: string, bytes: number) {
  const reply = await fetch(base + route, {
    method: "POST",
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(10_000),
  });
  const left = await stat(join(dir, route.slice(1) + ".bin")).then(
    (s) => `${s.size} bytes on disk`,
    () => "no file",
  );
  console.log(route, bytes, "->", reply.status, await reply.text(), "|", left);
}

try {
  await upload("/naive", 500_000);
  await upload("/naive", 5_000_000);
  await upload("/clean", 5_000_000);
} finally {
  server.closeAllConnections();
  server.close();
  await rm(dir, { recursive: true, force: true });
}
