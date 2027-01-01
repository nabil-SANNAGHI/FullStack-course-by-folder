// file: acme-orders/api-nest/src/jobs/import.processor.mts
// The consumer of "import-orders" jobs (Section 5.8.8). It re-enters the job's tenant,
// checks every row with the core's supplierOrders (the lazy, validating reader that the
// Part 01 import uses) and stores the whole batch with placeMany, one unit (Section
// 5.7.8): all rows, or none. placeMany logs "orders placed" once and emits no
// "order.stored" per row, so an imported order gets no receipt job (Section 5.8.7).
import { Inject, Injectable } from "@nestjs/common";
import type { OnModuleInit } from "@nestjs/common";
import { AppError } from "acme-orders";
import type { FeedPage, SupplierFeed, SupplierOrder } from "acme-orders";
import { supplierOrders } from "../../../src/orders/import-orders.mts";
import { OrdersService } from "../orders/orders.service.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { JOB_QUEUE } from "../tokens.mts";
import { IMPORT_JOB } from "./imports.service.mts";
import type { ImportJob } from "./imports.service.mts";
import type { Job, JobQueue } from "./job-queue.mts";
import { runAsTenant } from "./tenant-job.mts";

// The rows already in memory, served as pages: the shape the core reader takes.
export function feedOf(rows: readonly unknown[], pageSize = 100): SupplierFeed {
  return {
    requests: 0,
    async fetchPage(cursor: string | undefined): Promise<FeedPage> {
      const start = cursor === undefined ? 0 : Number(cursor);
      const end = start + pageSize;
      return { orders: rows.slice(start, end),
        nextCursor: end < rows.length ? String(end) : undefined };
    },
  };
}

@Injectable()
export class ImportProcessor implements OnModuleInit {
  readonly queue: JobQueue;
  readonly tenants: TenantContext;
  readonly orders: OrdersService;

  constructor(
    @Inject(JOB_QUEUE) queue: JobQueue,
    tenants: TenantContext,
    orders: OrdersService,
  ) {
    this.queue = queue;
    this.tenants = tenants;
    this.orders = orders;
  }

  onModuleInit(): void {
    this.queue.process<ImportJob>(IMPORT_JOB, (job) => this.importRows(job));
  }

  importRows(job: Job<ImportJob>): Promise<{ stored: number }> {
    return runAsTenant(this.tenants, job, async () => {
      const parsed: SupplierOrder[] = [];
      for await (const row of supplierOrders(feedOf(job.data.rows))) parsed.push(row);
      // a unit keeps one write per ref (Section 5.7.8): a ref twice would be counted
      // but stored once, so the import is refused whole, as POST /orders/batch does
      const refs = new Set<string>();
      for (const { ref } of parsed) {
        if (refs.has(ref)) throw new AppError("INVALID_INPUT", `ref ${ref} is twice`);
        refs.add(ref);
      }
      await this.orders.placeMany(parsed); // one unit: all rows, or none
      return { stored: parsed.length };
    });
  }
}
