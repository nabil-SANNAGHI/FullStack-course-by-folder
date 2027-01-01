// file: acme-orders/api-nest/test/production-deps.test.mts
// A package that api-nest/src imports is needed when the image runs `npm ci --omit=dev`
// (Section 5.10.8), so it must be a dependency, not a devDependency. The quote module
// imports @nestjs/microservices when it loads, even with no quote service configured.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { test } from "node:test";

const limit = { timeout: 30_000 };
const root = process.cwd(); // npm run test:nest runs in acme-orders/
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? sources(full) : full.endsWith(".mts") ? [full] : [];
  });
}

// The package names a file loads: `import x from "p"`, `export * from "p"`, a bare
// `import "p"` (a side effect) and `import("p")`. Type-only imports count too: they are
// rare in src, and a dependency that only a type names still belongs in the list.
const STATIC = /(?:^|\n)\s*(?:import|export)\s(?:[^;]*?\sfrom\s+)?"([^".#][^"]*)"/g;
const DYNAMIC = /\bimport\(\s*"([^".#][^"]*)"\s*\)/g;

function imported(): Set<string> {
  const names = new Set<string>();
  for (const file of sources(path.join(root, "api-nest/src"))) {
    const text = readFileSync(file, "utf8");
    for (const match of [...text.matchAll(STATIC), ...text.matchAll(DYNAMIC)]) {
      const spec = match[1] as string;
      if (spec.startsWith("node:") || builtinModules.includes(spec)) continue;
      const parts = spec.split("/");
      names.add(spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0] as string);
    }
  }
  return names;
}

test("every package the app imports is a production dependency", limit, () => {
  const missing = [...imported()]
    .filter((name) => name !== "acme-orders" && !(name in pkg.dependencies))
    .sort();
  assert.deepEqual(missing, []);
});

test("the test-only packages stay out of the production list", limit, () => {
  assert.ok(imported().has("@nestjs/microservices"), "the scan sees the import");
  for (const name of ["@nestjs/testing", "@nestjs/platform-fastify", "fastify",
    "typescript"]) {
    assert.ok(name in pkg.devDependencies, `${name} is a devDependency`);
    assert.ok(!(name in pkg.dependencies), `${name} is not a dependency`);
    assert.ok(!imported().has(name), `${name} is not imported by the app`);
  }
});

test("the lock file records the same two lists as package.json", limit, () => {
  const lock = JSON.parse(readFileSync(path.join(root, "package-lock.json"), "utf8")) as {
    packages: Record<string, typeof pkg>;
  };
  const top = lock.packages[""] as typeof pkg;
  assert.deepEqual(top.dependencies, pkg.dependencies);
  assert.deepEqual(top.devDependencies, pkg.devDependencies);
});
