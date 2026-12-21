// file: examples/4.2/exercises/ex-waves/waves.mts
// Six identical pool jobs started together. The check runs this file with
// UV_THREADPOOL_SIZE=2 (Section 4.2.3); run it yourself the same way.
import { pbkdf2 } from "node:crypto";

const started = performance.now();
for (let job = 1; job <= 6; job += 1) {
  pbkdf2("secret", "salt", 400_000, 32, "sha512", () => {
    console.log(`job ${job}: ${Math.round(performance.now() - started)} ms`);
  });
}
