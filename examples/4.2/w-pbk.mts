// file: examples/4.2/w-pbk.mts (one pbkdf2 job, then report to the creator)
import { pbkdf2 } from "node:crypto";
import { parentPort } from "node:worker_threads";

pbkdf2("secret", "salt", 400_000, 32, "sha512", () => parentPort?.postMessage("done"));
