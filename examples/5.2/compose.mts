// file: examples/5.2/compose.mts
// Two apps in one process, each over its own fake repository, answer with their own
// data. Also: the settings are read from each app, and a bad prefix fails at start.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createApp } from "./compose/create-app.mts";
import { memoryRepository } from "./compose/repository.mts";

const a = createApp({ repository: memoryRepository([{ ref: "A-1", qty: 1 }]) });
const b = createApp({ repository: memoryRepository([{ ref: "B-1", qty: 2 }]) });
const servers = [a.listen(0, "127.0.0.1"), b.listen(0, "127.0.0.1")];
await Promise.all(servers.map((server) => once(server, "listening")));
try {
  for (const [i, name] of ["app A", "app B"].entries()) {
    const { port } = servers[i]!.address() as AddressInfo;
    const answers: string[] = [];
    for (const ref of ["A-1", "B-1"]) {
      const res = await fetch(`http://127.0.0.1:${port}/orders/${ref}`);
      answers.push(`${ref} ${res.status}`);
    }
    console.log(`${name}: ${answers.join(", ")}`);
  }
  console.log("case sensitive routing:", a.get("case sensitive routing"));
  try {
    createApp({ repository: memoryRepository(), prefix: "v1" });
  } catch (error) {
    if (error instanceof RangeError) console.log(`${error.name}: ${error.message}`);
  }
} finally {
  for (const server of servers) server.close();
  await Promise.all(servers.map((server) => once(server, "close")));
}
