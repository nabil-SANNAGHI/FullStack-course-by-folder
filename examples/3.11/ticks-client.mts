// file: examples/3.11/ticks-client.mts
// Usage: node ticks-client.mts <url> [--gzip]
// Prints the time to first byte and the arrival time of each "tick N" line.
import http from "node:http";
import zlib from "node:zlib";

const [url, flag] = process.argv.slice(2);
if (!url) throw new Error("usage: node ticks-client.mts <url> [--gzip]");
const start = performance.now();
const seconds = (digits: number): string =>
  ((performance.now() - start) / 1000).toFixed(digits);
const headers: Record<string, string> = {};
if (flag === "--gzip") headers["accept-encoding"] = "gzip";

http.get(url, { headers }, (res) => {
  let first = "";
  res.once("data", () => {
    first = seconds(3);
  });
  const gzipped = res.headers["content-encoding"] === "gzip";
  const body = gzipped ? res.pipe(zlib.createGunzip()) : res;
  const arrivals: string[] = [];
  body.on("data", (chunk: Buffer) => {
    for (const line of chunk.toString().split("\n")) {
      if (line.startsWith("tick ")) arrivals.push(seconds(2));
    }
  });
  body.on("end", () => {
    console.log(`ttfb ${first} s; ticks at ${arrivals.join(" ")}`);
  });
});
