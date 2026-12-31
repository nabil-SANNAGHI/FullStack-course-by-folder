// file: acme-orders/api-nest/src/jobs/imports.service.mts
// Submits an import as a job and reports its status (Section 5.8.8). The
// Idempotency-Key of Section 3.7.9 becomes a claim: the key is recorded before the first
// await, so two requests with one key cannot both add a job. The claims live in this
// process: another instance, or a restart, knows none (a database is Chapter 6.7).
import { createHash, randomUUID } from "node:crypto";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import type { JobInfo, JobQueue } from "./job-queue.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { JOB_QUEUE } from "../tokens.mts";
import type { ImportBodyDto, ImportStatus, ImportView } from "./imports.dto.mts";
import type { TenantJob } from "./tenant-job.mts";

export const IMPORT_JOB = "import-orders";

export interface ImportJob extends TenantJob {
  readonly rows: ImportBodyDto["rows"];
}

const STATUS: Record<JobInfo["state"], ImportStatus> = {
  waiting: "queued", active: "running", completed: "succeeded", failed: "failed",
};

@Injectable()
export class ImportsService {
  readonly queue: JobQueue;
  readonly tenants: TenantContext;
  // tenant + key -> the job it made and a fingerprint of the body that made it
  readonly claims = new Map<string, { id: string; fingerprint: string }>();

  constructor(@Inject(JOB_QUEUE) queue: JobQueue, tenants: TenantContext) {
    this.queue = queue;
    this.tenants = tenants;
  }

  async submit(key: string, body: ImportBodyDto):
  Promise<{ id: string; replayed: boolean }> {
    const tenant = this.tenants.current();
    // length-prefixed, so a tenant and a key cannot be re-split into another pair
    const claimKey = `${tenant.length}:${tenant}${key}`;
    // the same rows with their keys in another order are another body: a 409
    const fingerprint = createHash("sha256").update(JSON.stringify(body.rows))
      .digest("hex");
    const claimed = this.claims.get(claimKey);
    if (claimed !== undefined) {
      if (claimed.fingerprint !== fingerprint) {
        throw new ConflictException({ error: { code: "IDEMPOTENCY_KEY_REUSED",
          message: "this Idempotency-Key was used with a different body" } });
      }
      return { id: claimed.id, replayed: true };
    }
    const id = randomUUID();
    this.claims.set(claimKey, { id, fingerprint }); // no await since the check above
    try {
      await this.queue.add<ImportJob>(IMPORT_JOB, { tenant, rows: body.rows },
        { jobId: id });
    } catch (error: unknown) {
      // nothing was queued: the client may retry (a replay that came in meanwhile
      // got this id and will find no job: it is a 404, and its retry is accepted)
      this.claims.delete(claimKey);
      throw error;
    }
    return { id, replayed: false };
  }

  // Another tenant's job is not found, never forbidden: its existence is not shown.
  async status(id: string): Promise<ImportView | undefined> {
    const job = await this.queue.get(id);
    const tenant = this.tenants.current();
    if (job === undefined || job.name !== IMPORT_JOB) return undefined;
    if ((job.data as TenantJob).tenant !== tenant) return undefined;
    const base = { id: job.id, status: STATUS[job.state], attempts: job.attempts };
    if (job.state === "completed") {
      return { ...base, stored: (job.result as { stored: number }).stored };
    }
    if (job.state === "failed") return { ...base, error: job.failedReason ?? "failed" };
    return base;
  }
}
