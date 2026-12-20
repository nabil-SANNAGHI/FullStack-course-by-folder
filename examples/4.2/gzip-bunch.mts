// file: examples/4.2/gzip-bunch.mts (eight gzip jobs: do they finish in waves?)
import { randomBytes } from "node:crypto";
import { gzip } from "node:zlib";

const input = randomBytes(8 * 1024 * 1024);
const start = performance.now();
const done: number[] = [];
for (let job = 0; job < 8; job++) {
  gzip(input, () => {
    done.push(Math.round(performance.now() - start));
    if (done.length === 8) {
      const size = process.env.UV_THREADPOOL_SIZE ?? "unset (4)";
      console.log(`gzip, size ${size}: ${done.join(" ")} ms`);
    }
  });
}
