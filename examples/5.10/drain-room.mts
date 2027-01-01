// file: examples/5.10/drain-room.mts
// How much time a request has when the coordinator starts (Section 5.10.4). One startApp
// per case, scaled to SHUTDOWN_TIMEOUT_MS 2000 and READINESS_GRACE_MS 1000 (the lab's
// 10,000 and 5,000 keep the same ratio), with a plain server that answers /slow after
// the time in the query. The shutdown starts by a call, not a signal (port 0, never
// printed). Each case sends one request, starts the shutdown when the case says, and
// prints how the request ended, the exit code and whether the forced line was logged.
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { startApp } from "../../acme-orders/server/src/app/start-app.mts";

interface Case {
  readonly name: string;
  readonly handlerMs: number; // how long the handler takes
  readonly sendAfterSignalMs: number; // when the request is sent, from the signal
}

const cases: readonly Case[] = [
  { name: "in flight at the signal, 1600 ms", handlerMs: 1600, sendAfterSignalMs: -1 },
  {
    name: "sent at the end of the grace, 1600 ms",
    handlerMs: 1600,
    sendAfterSignalMs: 900,
  },
  { name: "in flight at the signal, 2600 ms", handlerMs: 2600, sendAfterSignalMs: -1 },
];

for (const item of cases) {
  const dir = await mkdtemp(path.join(tmpdir(), "drain-room-"));
  const rows: Record<string, unknown>[] = [];
  const codes: number[] = [];
  const env = {
    API_TOKEN: "a-test-token-of-20-chars-or-more",
    DATA_DIR: dir,
    SHUTDOWN_TIMEOUT_MS: "2000",
    READINESS_GRACE_MS: "1000",
  };
  const app = await startApp(env, {
    port: 0,
    diag: false,
    sink: (line) => void rows.push(JSON.parse(line) as Record<string, unknown>),
    exit: (code) => void codes.push(code),
    createServer: () => createServer((req, res) => {
      const ms = Number(new URL(req.url ?? "/", "http://x").searchParams.get("ms"));
      setTimeout(() => res.end("done"), ms);
    }),
  });
  const ask = (): Promise<string> =>
    fetch(`http://127.0.0.1:${app.port}/slow?ms=${item.handlerMs}`).then(
      (res) => `status ${res.status}`,
      () => "cut by the shutdown",
    );
  let outcome: Promise<string>;
  if (item.sendAfterSignalMs < 0) {
    outcome = ask();
    await sleep(50); // the request is in flight when the signal comes
    void app.shutdown.run("SIGTERM");
  } else {
    void app.shutdown.run("SIGTERM");
    await sleep(item.sendAfterSignalMs); // the server still accepts during the grace
    outcome = ask();
  }
  const result = await outcome;
  while (codes.length === 0) await sleep(10);
  const forced = rows.some((row) => row["msg"] === "shutdown forced");
  console.log(`${item.name}: ${result}, exit ${codes[0]}, forced line: ${forced}`);
  await rm(dir, { recursive: true, force: true });
}
