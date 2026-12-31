// file: acme-orders/api-nest/src/jobs/nightly-export.mts
// The nightly export (Sections 5.8.5 and 5.8.6): at 02:00 UTC each tenant's orders are
// read back as NDJSON. Every instance has this schedule, so the run first takes a lease
// from the JobLock; the instance that does not get it skips the night.
import { createWriteStream } from "node:fs";
import { mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { Inject, Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import type { Logger } from "../../../server/src/log/logger.mts";
import { OrdersService } from "../orders/orders.service.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { TenantSettings } from "../tenant/tenant-settings.mts";
import { EXPORT_DIR, JOB_LOCK, LOGGER } from "../tokens.mts";
import type { JobLock } from "./job-lock.mts";
import { inTenant } from "./tenant-job.mts";

const NIGHTLY = { name: "nightly-export", cron: "0 2 * * *", ttlMs: 30 * 60_000 };

@Injectable()
export class NightlyExport {
  readonly lock: JobLock;
  readonly orders: OrdersService;
  readonly tenants: TenantContext;
  readonly settings: TenantSettings;
  readonly logger: Logger;
  readonly dir: string | undefined;

  constructor(
    @Inject(JOB_LOCK) lock: JobLock,
    orders: OrdersService,
    tenants: TenantContext,
    settings: TenantSettings,
    @Inject(LOGGER) logger: Logger,
    @Inject(EXPORT_DIR) dir: string | undefined,
  ) {
    this.lock = lock;
    this.orders = orders;
    this.tenants = tenants;
    this.settings = settings;
    this.logger = logger;
    this.dir = dir;
  }

  @Cron(NIGHTLY.cron, { name: NIGHTLY.name, timeZone: "UTC" })
  async run(): Promise<Record<string, number> | undefined> {
    const lease = await this.lock.acquire(NIGHTLY.name, NIGHTLY.ttlMs);
    if (lease === undefined) {
      this.logger.info("nightly export skipped", { reason: "lock held elsewhere" });
      return undefined;
    }
    try {
      const counts: Record<string, number> = {};
      for (const tenant of Object.keys(this.settings.known)) {
        const work = (): Promise<number> => this.exportOne(tenant);
        counts[tenant] = await inTenant(this.tenants, tenant, work);
      }
      this.logger.info("nightly export done", { counts });
      return counts;
    } catch (error: unknown) {
      this.logger.error("nightly export failed", { error });
      throw error;
    } finally {
      await lease.release();
    }
  }

  // Lines are counted as they stream past; with a directory they are also written to a
  // temporary file that is renamed when complete (Section 4.5.5), so no reader sees half.
  private async exportOne(tenant: string): Promise<number> {
    let lines = 0;
    const count = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        for (const byte of chunk) if (byte === 10) lines += 1;
        done(null, chunk);
      },
    });
    const source = this.orders.exportLines();
    if (this.dir === undefined) {
      const discard = new Writable({ write: (_chunk, _encoding, done) => done() });
      await pipeline(source, count, discard);
      return lines;
    }
    await mkdir(this.dir, { recursive: true });
    const target = path.join(this.dir, `${tenant}.ndjson`);
    const partial = `${target}.tmp`;
    await pipeline(source, count, createWriteStream(partial));
    await rename(partial, target);
    return lines;
  }
}
