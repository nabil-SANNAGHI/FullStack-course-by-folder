// file: examples/5.8/tenant-cut.mts
// A cut copy of the tenant box (Section 5.6.7) and of the lab's tenant helper (Section
// 5.8.11): the real ones are a Nest provider and take the context as an argument. The
// box is an AsyncLocalStorage (Section 4.6.7); `current` fails closed when it is empty.
import { AsyncLocalStorage } from "node:async_hooks";
import { AppError } from "../../acme-orders/src/index.mts";
import type { Job } from "./job-queue.mts";

const box = new AsyncLocalStorage<string>();

export const asTenant = <T,>(tenant: string, work: () => T): T => box.run(tenant, work);

export function current(): string {
  const tenant = box.getStore();
  if (tenant === undefined) throw new Error("no tenant in this context: fail closed");
  return tenant;
}

// The job carries its tenant in its data; a job without one is refused for good (an
// AppError that is not retryable), and nothing falls back to a default tenant.
export function runAsTenant<T>(job: Job, work: () => Promise<T>): Promise<T> {
  const tenant = (job.data as { tenant?: unknown } | null)?.tenant;
  if (typeof tenant !== "string" || tenant === "") {
    throw new AppError("INVALID_INPUT", `job ${job.id} carries no tenant`);
  }
  return asTenant(tenant, work);
}
