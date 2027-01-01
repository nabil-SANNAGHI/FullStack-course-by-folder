// file: acme-orders/api-nest/test/upgrade-checklist.test.mts
// The mechanical half of an upgrade (Section 5.10.9): one version across the Nest
// packages, what is installed equals what package.json pins, every companion accepts
// the installed core, and TypeScript is the pin that course/versions.md records.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";

const limit = { timeout: 30_000 };
const require = createRequire(import.meta.url);
// the tests run with acme-orders/ as the working directory (npm run test:nest)
const file = (name: string) => readFileSync(path.join(process.cwd(), name), "utf8");
type Manifest = { version: string; peerDependencies?: Record<string, string> };
const pkg = JSON.parse(file("package.json")) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const pins: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies };
const installed = (name: string) => require(`${name}/package.json`) as Manifest;

// Released together with @nestjs/core: one version number.
const FAMILY = ["@nestjs/common", "@nestjs/core", "@nestjs/platform-express",
  "@nestjs/platform-fastify", "@nestjs/testing", "@nestjs/microservices"];
// Their own numbering: each must accept the core's major in its peer range.
const COMPANIONS = ["@nestjs/config", "@nestjs/schedule", "@nestjs/event-emitter",
  "@nestjs/terminus"];

test("the Nest family is one exact version, in the file and on disk", limit, () => {
  const wanted = pins["@nestjs/core"] as string;
  assert.match(wanted, /^\d+\.\d+\.\d+$/); // exact: no ^ and no ~
  for (const name of FAMILY) {
    assert.equal(pins[name], wanted, `${name} is pinned to ${pins[name]}`);
    const found = installed(name).version;
    assert.equal(found, wanted, `${name} is installed at ${found}`);
  }
});

test("every companion's peer range accepts the installed core's major", limit, () => {
  const major = installed("@nestjs/core").version.split(".")[0] as string;
  for (const name of COMPANIONS) {
    const peers = installed(name).peerDependencies ?? {};
    const range = peers["@nestjs/core"] ?? peers["@nestjs/common"] ?? "";
    const accepts = range.split("||").map((part) => part.trim())
      .some((part) => part === `^${major}` || part.startsWith(`^${major}.`));
    assert.ok(accepts, `${name} peers ${range}`);
  }
});

test("the version table of the course names what the lab installs", limit, () => {
  const rows = file("../course/versions.md").split("\n");
  // every row about the package names the pinned version, and there is at least one
  const has = (label: string, version: string | undefined) => {
    const about = rows.filter((row) => row.startsWith(`| ${label} `));
    return about.length > 0 && about.every((row) => row.includes(`| ${version}`));
  };
  assert.ok(has("NestJS (@nestjs/core)", pins["@nestjs/core"]));
  assert.ok(has("TypeScript", pins["typescript"]));
  assert.ok(has("@nestjs/terminus", pins["@nestjs/terminus"]));
});

test("TypeScript stays below 7 until the Nest CLI accepts it", limit, () => {
  assert.equal(pins["typescript"]?.split(".")[0], "6");
  assert.equal(installed("typescript").version, pins["typescript"]);
});
