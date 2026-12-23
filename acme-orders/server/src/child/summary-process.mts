// file: acme-orders/server/src/child/summary-process.mts
// The forked job (Section 4.9.11): count the orders per tenant in the log and reply
// with a Map over IPC serialization "advanced" (Section 4.9.5). Run it with fork().
import { createReadStream } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { parseSupplierOrder } from "acme-orders";
import { getContext, withContext } from "../context/request-context.mts";
import { LOG_NAME } from "../store/file-store.mts";
import { splitLines } from "../store/ndjson.mts";

export interface SummaryRequest {
  readonly dir: string;
  readonly requestId: string;
}

export interface SummaryReply {
  readonly requestId: string;
  readonly counts: Map<string, number>;
}

// A message is input, even from the parent (Section 4.9.5).
function isSummaryRequest(message: unknown): message is SummaryRequest {
  if (typeof message !== "object" || message === null) return false;
  const m = message as Partial<Record<keyof SummaryRequest, unknown>>;
  return typeof m.dir === "string" && typeof m.requestId === "string";
}

// The last row for a ref wins (Section 4.5.12), so count refs, not rows.
async function countByTenant(dir: string): Promise<Map<string, number>> {
  const tenantOf = new Map<string, string>();
  await pipeline(
    createReadStream(path.join(dir, LOG_NAME)),
    splitLines(),
    async (lines: AsyncIterable<string>) => {
      for await (const text of lines) {
        const row = parseSupplierOrder(JSON.parse(text));
        if (!row.ok) throw row.error;
        tenantOf.set(row.value.ref, row.value.tenantId);
      }
    },
  );
  const counts = new Map<string, number>();
  for (const tenant of tenantOf.values()) {
    counts.set(tenant, (counts.get(tenant) ?? 0) + 1);
  }
  return counts;
}

// process.send and process.disconnect are optional in @types/node (TS2722): send is
// checked once, here; a process with a channel has both.
const send = process.send?.bind(process);
if (send === undefined) throw new Error("run this file with fork()");

function finish(exitCode: number): void {
  process.exitCode = exitCode;
  process.disconnect?.(); // nothing else holds the process open, so it exits
}

process.once("message", (message: unknown) => {
  if (!isSummaryRequest(message)) return finish(1);
  // A summary spans tenants, so the restored context names none.
  const context = { requestId: message.requestId, tenantId: "*" };
  withContext(context, async () => {
    const counts = await countByTenant(message.dir);
    const reply: SummaryReply = { requestId: getContext()?.requestId ?? "", counts };
    send(reply, () => finish(0));
  }).catch(() => finish(1));
});
