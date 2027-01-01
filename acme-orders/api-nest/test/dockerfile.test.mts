// file: acme-orders/api-nest/test/dockerfile.test.mts
// What a test can say about an image without a daemon: the file's own promises. Comments
// are dropped and a line ended by a backslash is joined to the next, so `HEALTHCHECK`
// and `CMD` are read as the instructions Docker reads. The image itself is built and
// run in the lab (Section 5.10.12) when a daemon exists.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const limit = { timeout: 30_000 };
// the tests run with acme-orders/ as the working directory (npm run test:nest)
const read = (name: string) => readFileSync(path.join(process.cwd(), name), "utf8");

function instructions(text: string): string[] {
  return text.replaceAll(/\\\n/g, " ").split("\n")
    .map((line) => line.trim().replaceAll(/ +/g, " "))
    .filter((line) => line !== "" && !line.startsWith("#"));
}

const nest = instructions(read("api-nest/Dockerfile"));
const server = instructions(read("server/Dockerfile"));
const stage = (name: string) => {
  const from = nest.findIndex((line) => line.endsWith(` AS ${name}`));
  const next = nest.findIndex((line, i) => i > from && line.startsWith("FROM "));
  return nest.slice(from, next < 0 ? undefined : next);
};

test("three stages, and the last one is what ships", limit, () => {
  const names = nest.filter((line) => line.startsWith("FROM "))
    .map((line) => line.split(" AS ")[1]);
  assert.deepEqual(names, ["build", "deps", "runner"]);
  const runner = stage("runner");
  assert.ok(runner.includes("COPY --from=build /app/api-nest/dist ./api-nest/dist"));
  assert.ok(runner.includes("COPY --from=deps /app/node_modules ./node_modules"));
  assert.equal(runner.filter((line) => /npm (ci|run)/.test(line)).length, 0);
  assert.deepEqual(runner.filter((line) => line.startsWith("COPY ")), [
    "COPY --from=deps /app/node_modules ./node_modules",
    "COPY package.json ./",
    "COPY src ./src",
    "COPY --from=build /app/api-nest/dist ./api-nest/dist",
  ]);
});

test("each stage works in /app, and the two that install read the lock", limit, () => {
  for (const name of ["build", "deps", "runner"]) {
    assert.equal(stage(name)[1], "WORKDIR /app", name);
  }
  for (const name of ["build", "deps"]) {
    assert.equal(stage(name)[2], "COPY package.json package-lock.json ./", name);
  }
  const build = stage("build");
  assert.ok(build.includes("RUN npm ci --ignore-scripts"));
  assert.ok(build.includes("RUN npm run build:nest"));
  assert.ok(build.indexOf("RUN npm ci --ignore-scripts")
    < build.indexOf("RUN npm run build:nest"));
});

test("every stage starts from the Part 04 server's pinned base image", limit, () => {
  const arg = (lines: string[], name: string) =>
    lines.find((line) => line.startsWith(`ARG ${name}=`));
  const digest = arg(nest, "DIGEST");
  assert.match(digest ?? "", /^ARG DIGEST=sha256:[0-9a-f]{64}$/);
  assert.equal(digest, arg(server, "DIGEST"));
  assert.equal(arg(nest, "NODE_VERSION"), arg(server, "NODE_VERSION"));
  assert.ok(arg(nest, "BASE_IMAGE")?.endsWith("@${DIGEST}"));
  const from = nest.filter((line) => line.startsWith("FROM "));
  assert.ok(from.every((line) => line.startsWith("FROM ${BASE_IMAGE} AS ")));
});

test("production dependencies, a non-root user, exec-form CMD, a probe", limit, () => {
  assert.ok(stage("runner").includes("ENV DATA_DIR=/data PORT=3000 HOST=0.0.0.0"));
  assert.ok(stage("runner").includes("EXPOSE 3000"));
  assert.ok(stage("runner").includes("RUN mkdir /data && chown node:node /data"));
  assert.ok(stage("deps").includes("RUN npm ci --omit=dev --ignore-scripts"));
  const runner = stage("runner");
  assert.ok(runner.includes("USER node"));
  const cmd = runner.find((line) => line.startsWith("CMD "));
  assert.ok(cmd?.startsWith('CMD ["node", "--max-old-space-size-percentage=75", '));
  const probe = runner.find((line) => line.startsWith("HEALTHCHECK ")) ?? "";
  assert.ok(probe.startsWith(
    "HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD [",
  ));
  assert.ok(probe.includes("${process.env.PORT}/livez`"));
  assert.ok(probe.includes("process.exit(+!r.ok)"));
  assert.ok(runner.indexOf("USER node") < runner.indexOf(cmd as string));
});

test("the ignore file keeps the tests, the web apps and the secrets out", limit, () => {
  const ignored = read("api-nest/Dockerfile.dockerignore").split("\n")
    .filter((line) => line !== "" && !line.startsWith("#"));
  assert.deepEqual(ignored, ["node_modules", "web", "web-next", "dist", ".git", ".env*",
    ".dev-orders", "**/*.test.mts", "**/test"]);
});
