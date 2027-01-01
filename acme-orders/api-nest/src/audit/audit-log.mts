// file: acme-orders/api-nest/src/audit/audit-log.mts
// What the audit consumer keeps: one row per order.created event, with the tenant and
// the request id of the request that stored the order.
import { Injectable } from "@nestjs/common";

export interface AuditRow {
  readonly tenant: string;
  readonly requestId: string;
  readonly ref: string;
}

@Injectable()
export class AuditLog {
  readonly rows: AuditRow[] = [];
  // a test waits on this, not on a clock
  readonly waiters: Array<() => void> = [];

  record(row: AuditRow): void {
    this.rows.push(row);
    for (const wake of this.waiters.splice(0)) wake();
  }

  until(count: number): Promise<void> {
    return new Promise<void>((resolve) => {
      const check = (): void => {
        if (this.rows.length >= count) resolve();
        else this.waiters.push(check);
      };
      check();
    });
  }
}
