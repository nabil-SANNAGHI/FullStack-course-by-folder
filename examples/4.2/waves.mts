// file: examples/4.2/waves.mts (eight 190 ms pool jobs, when does each finish?)
import { pbkdf2 } from "node:crypto";

// pbkdf2 is only a stand-in for a call that takes a pool thread about 190 ms.
const start = performance.now();
const done: number[] = [];
for (let job = 0; job < 8; job++) {
  pbkdf2("secret", "salt", 400_000, 32, "sha512", () => {
    done.push(Math.round(performance.now() - start));
    if (done.length === 8) {
      const size = process.env.UV_THREADPOOL_SIZE ?? "unset (4)";
      console.log(`size ${size}: ${done.join(" ")} ms`);
    }
  });
}
