// file: examples/5.10/shutdown.mts
// Who stops a Nest process (Section 5.10.4). The parent forks this compiled file once
// per case (a child), sends a real SIGTERM to the pid `spawn` returned and prints what
// the child said and how it ended. Nothing waits on a clock: the parent waits for a
// line of the child. The child is Nest on Express (port 0, never printed) with hooks
// that say when they run. Modes: plain (enableShutdownHooks alone), exit (the same
// with useProcessExit), throws, held (a hook that never resolves), coordinated (the
// coordinator alone, Nest off signals), coordinated-held, both (two owners) and
// both-held (two owners, a coordinator step that never ends).
import "reflect-metadata";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { setImmediate as tick } from "node:timers/promises";
import type {
  BeforeApplicationShutdown, OnApplicationShutdown, OnModuleDestroy,
} from "@nestjs/common";
import { Controller, Get, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createCoordinator, say } from "./coordinator-cut.mts";

const [, , role, mode = ""] = process.argv;
const never = (): Promise<void> => new Promise<void>(() => undefined);

if (role === "child") {
  let server: Server | undefined;

  @Injectable()
  class Hooks
    implements OnModuleDestroy, BeforeApplicationShutdown, OnApplicationShutdown {
    async onModuleDestroy(): Promise<void> {
      say("onModuleDestroy");
      if (mode === "throws") throw new Error("destroy failed");
      if (mode === "held") {
        say("held");
        await never();
      }
    }
    beforeApplicationShutdown(signal?: string): void {
      say(`beforeApplicationShutdown ${signal ?? "undefined"}`);
    }
    onApplicationShutdown(signal?: string): void {
      say(`onApplicationShutdown ${signal ?? "undefined"}`);
    }
  }

  @Controller()
  class Routes {
    @Get("slow") async slow(): Promise<string> {
      say("handler started");
      while (server?.listening === true) await tick(); // false once close() began
      say("handler finishing");
      return "done";
    }
  }

  @Module({ controllers: [Routes], providers: [Hooks] })
  class AppModule {}

  const errors = {
    log: () => undefined,
    warn: () => undefined,
    error: (m: unknown) => say(`error: ${m instanceof Error ? m.message : String(m)}`),
  };
  const quiet = { logger: errors, abortOnError: false };
  const app = await NestFactory.create(AppModule, quiet);
  const coordinated = mode.startsWith("coordinated") || mode.startsWith("both");
  if (!mode.startsWith("coordinated")) {
    const useProcessExit = mode === "exit";
    app.enableShutdownHooks(["SIGTERM"], { useProcessExit });
  }
  await app.listen(0, "127.0.0.1");
  server = app.getHttpServer() as Server;
  if (coordinated) {
    const held = mode.endsWith("held");
    createCoordinator([
      { name: "not ready", run: () => (held ? never() : undefined) },
      { name: "drain", run: () => new Promise<void>((ok) => server?.close(() => ok())) },
      { name: "nest", run: () => app.close() },
    ]).installSignals();
  }
  if (["plain", "coordinated", "both"].includes(mode)) {
    say(`SIGTERM listeners: ${process.listenerCount("SIGTERM")}`);
  }
  if (mode === "held") {
    let seen = 0;
    process.on("SIGTERM", () => say(`signals seen ${++seen}`));
  }
  say(`PORT ${(server.address() as AddressInfo).port}`);
} else {
  async function run(
    title: string, childMode: string,
    act: (port: number, kill: (s: NodeJS.Signals) => void,
      until: (prefix: string) => Promise<void>) => Promise<string[]>,
  ): Promise<void> {
    const child = spawn(process.execPath, [process.argv[1] as string, "child", childMode],
      { stdio: ["ignore", "pipe", "inherit"] });
    const guard = setTimeout(() => child.kill("SIGKILL"), 60_000); // a safety net only
    guard.unref();
    const ended = new Promise<string>((resolve) => {
      child.on("exit", (code, signal) => resolve(`exit code=${code} signal=${signal}`));
    });
    const lines: string[] = [];
    const waiting: Array<() => void> = [];
    let closed = false;
    const wake = (): void => void waiting.splice(0).forEach((w) => w());
    const rl = createInterface({ input: child.stdout });
    rl.on("line", (line) => { lines.push(line); wake(); });
    rl.on("close", () => { closed = true; wake(); });
    let cursor = 0;
    const until = async (prefix: string): Promise<void> => {
      for (;;) {
        while (cursor < lines.length) {
          if (lines[cursor++]?.startsWith(prefix) === true) return;
        }
        if (closed) return;
        await new Promise<void>((resolve) => waiting.push(resolve));
      }
    };
    await until("PORT ");
    const port = Number(lines[cursor - 1]?.slice(5));
    const notes = await act(port, (s) => child.kill(s), until);
    const status = await ended;
    while (!closed) await new Promise<void>((resolve) => waiting.push(resolve));
    clearTimeout(guard);
    console.log(`== ${title}`);
    const shown = lines.filter((l) => !l.startsWith("PORT "));
    if (childMode === "both") {
      console.log(`  ${shown.find((l) => l.startsWith("SIGTERM")) ?? ""}`);
      const has = (line: string): boolean => shown.includes(line);
      const hooks = has("onApplicationShutdown SIGTERM");
      console.log(`  Nest ran its hooks with the signal: ${hooks}`);
      const steps = has("coordinator: step not ready");
      console.log(`  the coordinator ran its steps: ${steps}`);
      const ok = /code=[01] signal=null/.test(status);
      console.log(`  ended by itself, code 0 or 1: ${ok}`);
    } else {
      for (const l of shown) console.log(`  ${l}`);
      console.log(`  ${status}`);
    }
    for (const n of notes) console.log(`  (${n})`);
  }

  await run("1. enableShutdownHooks alone: the order", "plain",
    async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
  await run("2. a request in flight", "plain", async (port, kill, until) => {
    const url = `http://127.0.0.1:${port}/slow`;
    const pending = fetch(url, { signal: AbortSignal.timeout(20_000) })
      .then(async (r) => `client got ${r.status} ${await r.text()}`);
    await until("handler started");
    kill("SIGTERM");
    return [await pending];
  });
  await run("3. useProcessExit", "exit", async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
  await run("4. a destroy hook that throws", "throws", async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
  await run("5. a hook that never resolves, then a second SIGTERM", "held",
    async (_p, kill, until) => {
      kill("SIGTERM"); await until("held");
      kill("SIGTERM"); await until("signals seen 2");
      kill("SIGKILL");
      return ["the parent ended it: Nest ignored the second SIGTERM"];
    });
  await run("6. the coordinator alone", "coordinated", async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
  await run("7. the coordinator, a step that never ends, a second SIGTERM",
    "coordinated-held", async (_p, kill, until) => {
      kill("SIGTERM"); await until("coordinator: step not ready");
      kill("SIGTERM"); return [];
    });
  await run("8. two owners", "both", async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
  await run("9. two owners, a step that never ends", "both-held",
    async (_p, kill, until) => {
    kill("SIGTERM"); await until("onApplicationShutdown"); return [];
  });
}
