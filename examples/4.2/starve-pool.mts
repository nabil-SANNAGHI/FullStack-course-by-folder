// file: examples/4.2/starve-pool.mts (a full pool delays unrelated pool calls)
import { pbkdf2 } from "node:crypto";
import { readFile } from "node:fs";
import { lookup } from "node:dns";
import { createServer, get } from "node:http";

const busy = Number(process.argv[2] ?? 0);
const file = new URL("./six-bytes.txt", import.meta.url);
const start = performance.now();
const ms = (): number => Math.round(performance.now() - start);

for (let job = 0; job < busy; job++) {
  pbkdf2("secret", "salt", 400_000, 32, "sha512", () => {
    console.log(`pbkdf2 job ${job + 1} done at ${ms()} ms`);
  });
}

const server = createServer((_req, res) => res.end("ok"));
server.listen(0, "127.0.0.1", () => {
  const { port } = server.address() as { port: number };
  setTimeout(() => {
    const asked = ms();
    readFile(file, () => console.log(`readFile waited ${ms() - asked} ms`));
    lookup("localhost", () => console.log(`lookup waited ${ms() - asked} ms`));
    get({ port, host: "127.0.0.1" }, (res) => {
      res.resume();
      res.on("end", () => {
        console.log(`http waited ${ms() - asked} ms`);
        server.close();
      });
    });
  }, 20);
});
