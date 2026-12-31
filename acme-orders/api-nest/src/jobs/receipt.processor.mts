// file: acme-orders/api-nest/src/jobs/receipt.processor.mts
// The consumer of "order-receipt" jobs (Section 5.8.7). It registers its handler when
// the module starts, re-enters the job's tenant, reads the stored order back and logs
// the receipt (there is no mail server: the log row stands for it).
import { Inject, Injectable } from "@nestjs/common";
import type { OnModuleInit } from "@nestjs/common";
import { AppError } from "acme-orders";
import type { Logger } from "../../../server/src/log/logger.mts";
import { OrdersService } from "../orders/orders.service.mts";
import { TenantContext } from "../tenant/tenant-context.mts";
import { JOB_QUEUE, LOGGER } from "../tokens.mts";
import type { JobQueue } from "./job-queue.mts";
import { runAsTenant } from "./tenant-job.mts";
import type { TenantJob } from "./tenant-job.mts";

export interface ReceiptJob extends TenantJob {
  readonly ref: string;
}

@Injectable()
export class ReceiptProcessor implements OnModuleInit {
  readonly queue: JobQueue;
  readonly tenants: TenantContext;
  readonly orders: OrdersService;
  readonly logger: Logger;

  constructor(
    @Inject(JOB_QUEUE) queue: JobQueue,
    tenants: TenantContext,
    orders: OrdersService,
    @Inject(LOGGER) logger: Logger,
  ) {
    this.queue = queue;
    this.tenants = tenants;
    this.orders = orders;
    this.logger = logger;
  }

  onModuleInit(): void {
    this.queue.process<ReceiptJob>("order-receipt", (job) => this.receipt(job));
  }

  receipt(job: { readonly id: string; readonly data: ReceiptJob }): Promise<void> {
    return runAsTenant(this.tenants, job, async () => {
      const { tenant, ref } = job.data;
      const order = await this.orders.find(ref);
      if (order === undefined) throw new AppError("INVALID_INPUT", "order is gone");
      this.logger.info("receipt sent", { ref, tenant, lines: order.lines.length });
    });
  }
}
