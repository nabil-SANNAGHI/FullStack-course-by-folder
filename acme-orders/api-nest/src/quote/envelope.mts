// file: acme-orders/api-nest/src/quote/envelope.mts
// A message that leaves the process carries its own context (Section 5.9.6): the tenant
// and the request id travel in the envelope, and the receiver opens a box of its own.
import { RpcException } from "@nestjs/microservices";
import { withContext } from "../../../server/src/context/request-context.mts";
import { TenantContext } from "../tenant/tenant-context.mts";

export interface Meta {
  readonly tenant: string;
  readonly requestId: string;
}

export interface Envelope<T> {
  readonly meta: Meta;
  readonly payload: T;
}

// The sender: the tenant is the caller's, and `current()` fails closed with no tenant.
export function seal<T>(
  tenants: TenantContext,
  requestId: string | undefined,
  payload: T,
): Envelope<T> {
  return { meta: { tenant: tenants.current(), requestId: requestId ?? "none" }, payload };
}

// The receiver: refuses a message with no tenant, then runs `work` in a tenant box and
// a request context of its own.
export async function open<T, R>(
  tenants: TenantContext,
  message: unknown,
  work: (payload: T) => Promise<R> | R,
): Promise<R> {
  const meta = (message as { meta?: Partial<Meta> } | null)?.meta;
  const tenant = meta?.tenant;
  if (typeof tenant !== "string" || tenant === "") {
    throw new RpcException({
      code: "INVALID_INPUT", message: "the message carries no tenant",
    });
  }
  const requestId = typeof meta?.requestId === "string" ? meta.requestId : "none";
  const payload = (message as { payload: T }).payload;
  return tenants.run(() => {
    tenants.resolve(tenant);
    return withContext({ requestId, tenantId: tenant }, async () => work(payload));
  });
}
