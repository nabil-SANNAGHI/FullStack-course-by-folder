// file: acme-orders/api-nest/src/jobs/order-stored.listener.mts
// An in-process event listener (Section 5.8.7): when an order is stored it adds a
// "order-receipt" job. The event is fast and may be lost with the process; the job is the
// part that is retried, and it carries the tenant because the event's context does not
// cross the queue (Section 5.8.4).
import { Inject, Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { TenantContext } from "../tenant/tenant-context.mts";
import { JOB_QUEUE } from "../tokens.mts";
import type { JobQueue } from "./job-queue.mts";
import type { ReceiptJob } from "./receipt.processor.mts";

export interface OrderStored {
  readonly ref: string;
}

@Injectable()
export class OrderStoredListener {
  readonly queue: JobQueue;
  readonly tenants: TenantContext;

  constructor(@Inject(JOB_QUEUE) queue: JobQueue, tenants: TenantContext) {
    this.queue = queue;
    this.tenants = tenants;
  }

  @OnEvent("order.stored")
  async onStored(event: OrderStored): Promise<void> {
    // read before the first await, inside the emitter's call: the request's tenant
    const tenant = this.tenants.current();
    await this.queue.add<ReceiptJob>("order-receipt", { tenant, ref: event.ref });
  }
}
