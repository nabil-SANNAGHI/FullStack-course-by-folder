// file: examples/4.7/dns-pool.mts
// Does dns.lookup wait behind busy libuv pool threads? Three trials, no timing.
import { lookup } from "node:dns/promises";
import { pbkdf2 } from "node:crypto";

const size = process.env.UV_THREADPOOL_SIZE ?? "unset (default 4)";
console.log("UV_THREADPOOL_SIZE:", size);

async function trial(n: number) {
  const order: string[] = [];
  const jobs = Array.from({ length: 4 }, (_, i) =>
    new Promise<void>((resolve, reject) => {
      pbkdf2("secret", "salt", 1_500_000, 32, "sha512", (err) => {
        if (err) return reject(err);
        order.push(`pbkdf2-${i}`);
        resolve();
      });
    }),
  );
  const lookedUp = lookup("localhost").then((found) => {
    order.push("lookup");
    return found;
  });
  const [found] = await Promise.all([lookedUp, ...jobs]);
  console.log(`trial ${n}: lookup finished at position`, order.indexOf("lookup") + 1,
    "of", order.length, found);
}

for (let n = 1; n <= 3; n++) await trial(n);
