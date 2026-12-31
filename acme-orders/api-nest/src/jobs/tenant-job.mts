// file: acme-orders/api-nest/src/jobs/tenant-job.mts
// A job runs outside any request, so the tenant box of Section 5.6.7 is empty there:
// AsyncLocalStorage does not cross a queue (Section 5.8.4). The job's data carries the
// tenant id, and the worker opens a box and fills it before it touches a repository.
import { AppError } from "acme-orders";
import { TenantContext } from "../tenant/tenant-context.mts";

export interface TenantJob {
  readonly tenant: string;
}

// A box of this tenant around `work`: for code that has the id, such as the nightly run.
export function inTenant<T>(
  context: TenantContext,
  tenant: string,
  work: () => Promise<T>,
): Promise<T> {
  return context.run(() => {
    context.resolve(tenant);
    return work();
  });
}

// The job carries its tenant in its data; a job without one is refused for good (an
// AppError that is not retryable), and nothing falls back to a default tenant.
export function runAsTenant<T>(
  context: TenantContext,
  job: { readonly id: string; readonly data: unknown },
  work: () => Promise<T>,
): Promise<T> {
  const tenant = (job.data as { tenant?: unknown } | null)?.tenant;
  if (typeof tenant !== "string" || tenant === "") {
    throw new AppError("INVALID_INPUT", `job ${job.id} carries no tenant`);
  }
  return inTenant(context, tenant, work);
}
