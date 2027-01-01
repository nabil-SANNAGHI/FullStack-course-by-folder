// file: examples/5.10/startup-cost.mts
// What starting costs (Section 5.10.7). A child process (this compiled file, run with an
// argument) boots a Nest application with N providers in a chain and reports the time
// from before create() to after init(); more children time the import of a package and
// run one boot under --cpu-prof, and the parent groups the profile's self time by
// package. The output has only what never varies. Every timing goes to the file named by
// SAMPLES (two saved runs, quoted through examples/5.10/samples.mjs). No port is opened;
// no pid, path or duration is printed; the profile folder is removed at the end.
import "reflect-metadata";
import { spawn } from "node:child_process";
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Module } from "@nestjs/common";
import type { Provider } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

let built = 0; // how many factories ran in this process

// n factory providers in a chain: each one is injected with the one before it.
function chain(n: number): { providers: Provider[]; last: symbol } {
  const tokens = Array.from({ length: n }, (_, i) => Symbol(`p${i}`));
  const providers = tokens.map((token, i): Provider => ({
    provide: token,
    useFactory: (previous?: number) => { built += 1; return (previous ?? 0) + 1; },
    inject: i === 0 ? [] : [tokens[i - 1] as symbol],
  }));
  return { providers, last: tokens[n - 1] as symbol };
}

const child = process.argv[2];
if (child === "boot" || child === "preview") {
  const { providers, last } = chain(Number(process.argv[3]));
  @Module({ providers })
  class AppModule {}
  const begin = performance.now();
  const app = await NestFactory.create(AppModule, {
    logger: false, abortOnError: false, preview: child === "preview",
  });
  await app.init();
  const ms = performance.now() - begin;
  const end = child === "boot" ? app.get<number>(last) : -1;
  await app.close();
  process.stdout.write(`RESULT ${ms.toFixed(1)} ${built} ${end}\n`);
} else if (child === "import") {
  const begin = performance.now();
  await import(process.argv[3] as string);
  process.stdout.write(`RESULT ${(performance.now() - begin).toFixed(1)}\n`);
} else {
  const run = (args: string[]): Promise<string[]> => new Promise((resolve) => {
    const c = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "inherit"] });
    let out = "";
    c.stdout.on("data", (d: Buffer) => (out += d));
    c.on("exit", () => resolve(/RESULT (.*)/.exec(out)?.[1]?.split(" ") ?? []));
  });
  const self = process.argv[1] as string;
  const samples = process.env["SAMPLES"];
  const save = (line: string): void => {
    if (samples !== undefined) appendFileSync(samples, `${line}\n`);
  };

  console.log("== 1. boot time against the number of providers");
  const perProvider: number[] = [];
  for (const n of [10, 100, 1000, 3000]) {
    const [ms, calls, end] = await run([self, "boot", String(n)]);
    const ok = Number(calls) === n && Number(end) === n;
    const verdict = ok ? "ok" : "BAD";
    console.log(`${n} providers: built ${calls}, last value ${end}, ${verdict}`);
    save(`boot ${n} providers: ${ms} ms`);
    perProvider.push(Number(ms) / n);
  }
  const falls = perProvider.every((x, i) => i === 0 || x < (perProvider[i - 1] ?? 0));
  console.log(`boot time divided by providers falls as the count grows: ${falls}`);

  console.log("== 2. loading the packages (after @nestjs/core and common)");
  const names = ["express", "fastify", "@nestjs/platform-express",
    "@nestjs/platform-fastify", "@nestjs/terminus"];
  for (const name of names) {
    const [ms] = await run([self, "import", name]);
    console.log(`${name}: imported ${ms !== undefined ? "ok" : "FAILED"}`);
    save(`import ${name}: ${ms} ms`);
  }

  console.log("== 3. what if the boot is a preview");
  const [, calls] = await run([self, "preview", "1000"]);
  console.log(`preview: built ${calls} of 1000`);

  console.log("== 4. one --cpu-prof of a 1000-provider boot, self time by package");
  const dir = mkdtempSync(join(tmpdir(), "startup-"));
  try {
    await run(["--cpu-prof", `--cpu-prof-dir=${dir}`, self, "boot", "1000"]);
    const file = readdirSync(dir).find((f) => f.endsWith(".cpuprofile"));
    console.log(`profile written: ${file !== undefined}`);
    const profile = JSON.parse(readFileSync(join(dir, file as string), "utf8")) as {
      nodes: { id: number; callFrame: { url: string } }[];
      samples: number[]; timeDeltas: number[];
    };
    const urls = new Map(profile.nodes.map((n) => [n.id, n.callFrame.url] as const));
    const bucket = (url: string): string => {
      const m = /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(url);
      if (m !== null) return m[1] as string;
      if (url.startsWith("node:")) return "node internals";
      return url === "" ? "(native, gc, idle)" : "this program";
    };
    const total = new Map<string, number>();
    profile.samples.forEach((id, i) => {
      const b = bucket(urls.get(id) ?? "");
      total.set(b, (total.get(b) ?? 0) + (profile.timeDeltas[i] ?? 0));
    });
    const ranked = [...total].sort((a, b) => b[1] - a[1]);
    const sum = ranked.reduce((s, [, t]) => s + t, 0);
    const share = (b: string): number => Math.round(((total.get(b) ?? 0) / sum) * 100);
    const top = ranked.filter(([b]) => b !== "(native, gc, idle)").map(([b]) => b);
    console.log(`packages in the profile: ${["@nestjs/core", "@nestjs/common"]
      .filter((b) => total.has(b)).join(", ")}`);
    console.log(`node internals lead the packages: ${top[0] === "node internals"}`);
    console.log(`@nestjs/core is a minority: ${share("@nestjs/core") < 50}`);
    save(`profile shares %: ${ranked.slice(0, 6).map(([b]) => `${b} ${share(b)}`)
      .join(", ")}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
