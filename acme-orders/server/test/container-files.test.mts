// file: acme-orders/server/test/container-files.test.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadShutdownConfig } from "../src/shutdown/shutdown-config.mts";

// These tests read text files, never Docker: what a container does is claimed only by
// the demo run (examples/4.11/lab-b-demo.sh). They catch an edit that breaks a rule.
const read = (name: string): string =>
  readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

// Instructions with comments dropped and `\` continuation lines joined.
function instructions(name: string): string[] {
  const text = read(name).replace(/\\\n\s*/g, "");
  return text.split("\n").filter((line) => line !== "" && !line.startsWith("#"));
}
const docker = instructions("Dockerfile");
const last = (prefix: string): string =>
  docker.filter((line) => line.startsWith(prefix)).at(-1) ?? "";

// Copied from course/versions.md (node:26.14.0-bookworm-slim): a new base image is a
// decision, so this test fails until the Dockerfile and the constant change together.
const TAG = "26.14.0";
const DIGEST = "sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c";

test("CMD is exec form and starts serve-prod.mts", () => {
  const cmds = docker.filter((line) => /^(CMD|ENTRYPOINT)\b/.test(line));
  assert.equal(cmds.length, 1);
  const cmd = last("CMD ");
  assert.ok(cmd.startsWith("CMD ["), "shell form runs under /bin/sh as PID 1");
  const argv = JSON.parse(cmd.slice(4)) as string[];
  assert.equal(argv[0], "node");
  assert.equal(argv.at(-1), "server/bin/serve-prod.mts");
});

test("the final stage runs as node and listens beyond loopback", () => {
  const from = docker.map((line) => line.startsWith("FROM ")).lastIndexOf(true);
  const stage = docker.slice(from);
  assert.ok(stage.includes("USER node"));
  const user = stage.indexOf("USER node");
  assert.ok(user < stage.findIndex((line) => line.startsWith("CMD ")));
  assert.ok(!stage.includes("USER root"));
  // The data folder is made for node before USER: a root-owned one is not writable.
  const chown = stage.findIndex((line) => line.includes("chown node:node /data"));
  assert.ok(chown >= 0 && chown < user);
  assert.ok(stage.some((line) => /^ENV .*\bHOST=0\.0\.0\.0\b/.test(line)));
});

test("HEALTHCHECK and the pod's liveness ask /livez, readiness asks /readyz", () => {
  const check = last("HEALTHCHECK ");
  assert.ok(check.includes("/livez"));
  assert.ok(!check.includes("/readyz")); // a busy dependency must not restart the pod
  assert.ok(check.includes('CMD ["node"'), "exec form: no shell in the image");
  const yaml = read("deploy/pod.yaml");
  const path = (probe: string): string | undefined =>
    new RegExp(`${probe}:\\n\\s+httpGet: \\{ path: (\\S+),`).exec(yaml)?.[1];
  assert.equal(path("startupProbe"), "/livez");
  assert.equal(path("livenessProbe"), "/livez");
  assert.equal(path("readinessProbe"), "/readyz");
});

test("the base image has a tag and a digest, and nothing floats", () => {
  assert.ok(docker.includes(`ARG NODE_VERSION=${TAG}`));
  assert.ok(docker.includes(`ARG DIGEST=${DIGEST}`));
  assert.ok(
    docker.includes("ARG BASE_IMAGE=node:${NODE_VERSION}-bookworm-slim@${DIGEST}"),
  );
  const froms = docker.filter((line) => line.startsWith("FROM "));
  assert.equal(froms.length, 2);
  assert.ok(froms.every((line) => line.startsWith("FROM ${BASE_IMAGE} AS ")));
  assert.ok(!read("Dockerfile").includes(":latest"));
});

test("dev dependencies stay out; the context leaves out secrets and tests", () => {
  assert.ok(docker.includes("RUN npm ci --omit=dev"));
  assert.ok(docker.includes("COPY --from=deps /app/node_modules ./node_modules"));
  const ignored = instructions("Dockerfile.dockerignore");
  const wanted = ["node_modules", "web", ".env*", "**/*.test.mts", "server/test", ".git"];
  for (const entry of wanted) {
    assert.ok(ignored.includes(entry), `${entry} is ignored`);
  }
});

test("the pod's grace period outlasts the preStop and the shutdown timeout", () => {
  const yaml = read("deploy/pod.yaml");
  const grace = Number(/terminationGracePeriodSeconds: (\d+)/.exec(yaml)?.[1]);
  const preStop = Number(/command: \["sleep", "(\d+)"\]/.exec(yaml)?.[1]);
  assert.ok(grace > 0 && preStop > 0, "both numbers are in the file");
  const { SHUTDOWN_TIMEOUT_MS, READINESS_GRACE_MS } = loadShutdownConfig({});
  const marginMs = 5_000; // Section 4.11.10's rule
  // The readiness wait runs inside the shutdown timeout (Section 4.11.11): not added.
  assert.ok(grace * 1_000 > preStop * 1_000 + SHUTDOWN_TIMEOUT_MS + marginMs);
  // The pod spells out the same defaults the code has.
  const defaults = { SHUTDOWN_TIMEOUT_MS, READINESS_GRACE_MS };
  for (const [name, value] of Object.entries(defaults)) {
    assert.match(yaml, new RegExp(`${name}\\n\\s+value: "${value}"`));
  }
});

test("the heap percentage is a bound below the container limit, not 100", () => {
  const argv = JSON.parse(last("CMD ").slice(4)) as string[];
  const flag = argv.find((arg) => arg.startsWith("--max-old-space-size-percentage="));
  const percent = Number(flag?.split("=")[1]);
  // The value itself (75) is a measured example; 100 would let the heap limit equal
  // the container limit, which is the OOM kill of Section 4.11.8.
  assert.ok(percent > 0 && percent < 100, `percentage ${percent}`);
});

test("one port: PORT, EXPOSE, the pod's container and its probes agree", () => {
  const env = docker.find((line) => line.startsWith("ENV "));
  const port = /\bPORT=(\d+)\b/.exec(env ?? "")?.[1];
  assert.ok(port !== undefined);
  assert.ok(docker.includes(`EXPOSE ${port}`));
  const yaml = read("deploy/pod.yaml");
  const ports = [...yaml.matchAll(/(?:port|containerPort): (\d+)/g)].map((m) => m[1]);
  assert.equal(ports.length, 4); // the container and three probes
  assert.ok(ports.every((found) => found === port));
});
