// file: acme-orders/api-nest/test/hosted-helpers.mts
// Shared by the tests of Chapter 5.10: startApp on port 0 with Nest as its server, the
// host attached to the app's Health, and the log rows in a list. No fixed port.
import type { TestContext } from "node:test";
import { startApp } from "../../server/src/app/start-app.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN, tempDir } from "./helpers.mts";
import type { Row } from "./helpers.mts";

export const staff = { authorization: "Bearer tok-ana" } as const;
export const shopper = { authorization: "Bearer tok-bo" } as const;

export async function startHosted(
  t: TestContext,
  extra: Record<string, string> = {},
  options: { readonly attach?: boolean; readonly signals?: boolean } = {},
) {
  const { attach = true, signals = false } = options;
  const dir = await tempDir(t);
  const env = { API_TOKEN: TOKEN, DATA_DIR: dir, READINESS_GRACE_MS: "0", ...extra };
  const host = createNestHost(env);
  const rows: Row[] = [];
  const codes: number[] = [];
  const app = await startApp(env, {
    port: 0,
    diag: false,
    signals,
    sink: (line) => void rows.push(JSON.parse(line) as Row),
    exit: (code) => void codes.push(code),
    createServer: host.createServer,
    extraSteps: [{ name: "nest", run: () => host.close() }],
  });
  if (attach) host.attach(app.health);
  t.after(async () => {
    app.server.close();
    await host.close();
  });
  return { app, host, rows, codes, dir, url: `http://127.0.0.1:${app.port}` };
}
