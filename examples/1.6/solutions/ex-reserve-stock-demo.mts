// file: examples/1.6/solutions/ex-reserve-stock-demo.mts
// The starter's run: Ann's audit write is slow (40 ms), Ben's fast (10 ms)
import { Inventory } from "./ex-reserve-stock.mts";

const auditLog: string[] = [];
const latency = new Map<string, number>([
  ["Ann", 40],
  ["Ben", 10],
]);

// A simulated audit store: the delay depends on who is reserving.
function writeAudit(line: string): Promise<void> {
  const who = line.split(" ")[0] ?? "";
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      auditLog.push(line);
      resolve();
    }, latency.get(who) ?? 0);
  });
}

async function main(): Promise<void> {
  const inventory = new Inventory([["MUG", 5]], writeAudit);
  await Promise.all([
    inventory.reserve("MUG", 1, "Ann"),
    inventory.reserve("MUG", 1, "Ben"),
  ]);
  console.log("stock:", inventory.stockOf("MUG"));
  console.log("audit:", auditLog.join(" | "));
}

main();
