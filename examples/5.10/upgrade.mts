// file: examples/5.10/upgrade.mts
// Upgrading Nest (Section 5.10.9). Reads only what is installed in the repository root
// (package.json files and the .d.ts files of @nestjs/common and @nestjs/core) plus
// range strings copied from the registry probe (plan-probes/10-upgrade-output.txt).
// Part one: what the installed Nest 12 says about itself. Part two: a small peer-range
// check, against the real Terminus and against a made-up companion that still peers
// Nest 11. Part three: the TypeScript pin against the two ranges that hold it. Part
// four: every @deprecated declaration in the installed typings. Part five: Node's own
// switches for a team's deprecations, one child process each. Run from the repository
// root. No port, pid, path or duration is printed.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const modules = join(process.cwd(), "node_modules");
const manifest = (name: string) =>
  JSON.parse(readFileSync(join(modules, name, "package.json"), "utf8")) as {
    version: string; type?: string; dependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };

const core = manifest("@nestjs/core");
console.log("== what the installed Nest says");
console.log(`@nestjs/core ${core.version}: type ${core.type ?? "commonjs"}`);
console.log(`express under the adapter: ${manifest("@nestjs/platform-express")
  .dependencies?.express}`);

// A cut range check: "^", "~", ">= <" pairs and "||" only (the node-semver package
// does the full job; it is not a dependency of this repository).
const parse = (v: string) => v.split(".").map((p) => Number(p.replace(/\D.*$/, "")));
const cmp = (a: number[], b: number[]) =>
  [0, 1, 2].map((i) => (a[i] ?? 0) - (b[i] ?? 0)).find((d) => d !== 0) ?? 0;
function satisfies(range: string, version: string): boolean {
  const v = parse(version);
  return range.split("||").some((alt) => alt.trim().split(/\s+/).every((c) => {
    const m = /^(\^|~|>=|<)?(.+)$/.exec(c);
    const op = m?.[1] ?? "", base = parse(m?.[2] ?? "0");
    if (op === ">=") return cmp(v, base) >= 0;
    if (op === "<") return cmp(v, base) < 0;
    const upper = op === "~" ? [base[0] ?? 0, (base[1] ?? 0) + 1] : [(base[0] ?? 0) + 1];
    return cmp(v, base) >= 0 && cmp(v, upper) < 0;
  }));
}

console.log("== companions: does the peer range accept this Nest?");
const companions: [string, string | undefined][] = [
  ["@nestjs/terminus", manifest("@nestjs/terminus").peerDependencies?.["@nestjs/core"]],
  ["acme-legacy-plugin (made up)", "^11.0.0"],
];
for (const [name, range] of companions) {
  const ok = range !== undefined && satisfies(range, core.version);
  console.log(`${name}: peers "${range}", accepts ${core.version}: ${ok ? "yes" : "NO"}`);
}

console.log("== the TypeScript pin");
const installed = manifest("typescript").version;
const holds: [string, string][] = [
  ["the Nest CLI 12.1.0", "~6.0.2"],
  ["typescript-eslint 8.79.0", ">=4.8.4 <6.1.0"],
];
for (const candidate of [installed, "7.1.2"]) {
  const failed = holds.filter(([, r]) => !satisfies(r, candidate)).map(([n]) => n);
  const verdict = failed.length === 0 ? "both accept" : `refused by ${failed.join(", ")}`;
  console.log(`typescript ${candidate}: ${verdict}`);
}

console.log("== @deprecated in the installed typings");
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(
  (e) => e.isDirectory() ? walk(join(d, e.name))
    : e.name.endsWith(".d.ts") ? [join(d, e.name)] : []);
const body = "(?:(?!\\*/)[\\s\\S])*?";
const marked = new RegExp(`/\\*\\*${body}@deprecated${body}\\*/\\s*([^\\n]*)`, "g");
// A member is named with the class, interface or type that holds it.
const OWNER = /^(?:export )?(?:declare )?(?:abstract )?(?:class|interface|type) (\w+)/gm;
const names = new Set<string>();
for (const pkg of ["common", "core"]) {
  for (const file of walk(join(modules, "@nestjs", pkg))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(marked)) {
      const line = m[1] ?? "";
      const name = line.trim().replace(/[({<:;=].*$/, "")
        .replace(/^((export|declare|static|abstract|readonly|get|set|class|type) )+/, "");
      const owners = [...text.slice(0, m.index).matchAll(OWNER)];
      const indented = /[ \t]/.test(text[(m.index ?? 0) - 1] ?? "");
      const owner = indented ? owners.at(-1)?.[1] : undefined;
      names.add(`${pkg}: ${owner ? `${owner}.` : ""}${name.trim()}`);
    }
  }
}
console.log(`${names.size} deprecated declarations`);
for (const n of [...names].sort()) console.log(`  ${n}`);

console.log("== a team's own deprecation, under Node's switches");
const warn = `process.on("warning", (w) => console.log("warning event:", w.code));
  process.emitWarning("old api", { type: "DeprecationWarning", code: "DEP_ACME" });
  setImmediate(() => console.log("after"));`;
for (const flag of ["", "--no-deprecation", "--throw-deprecation"]) {
  const run = spawnSync(process.execPath, [...(flag ? [flag] : []), "-e", warn],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const out = run.stdout.trim().split("\n").filter(Boolean).join(" | ") || "nothing";
  console.log(`flag [${flag || "none"}]: exit ${run.status}; stdout: ${out}`);
}
