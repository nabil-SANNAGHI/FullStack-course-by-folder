// file: acme-orders/api-nest/src/tenant/tenant-settings.mts
// Per-tenant configuration: the "tenants" namespace (config/namespaces.mts) is the
// registry of known tenants and what each overrides; a lookup is by the tenant of the
// request. A tenant that is not in the registry is refused by the guard, never defaulted.
import { Inject, Injectable } from "@nestjs/common";
import { getConfigToken } from "@nestjs/config";
import type { TenantSettingsMap } from "../config/namespaces.mts";
import { TenantContext } from "./tenant-context.mts";

export interface TenantSettingsValues {
  readonly timeoutMs?: number;
}

@Injectable()
export class TenantSettings {
  readonly known: TenantSettingsMap;
  readonly context: TenantContext;

  constructor(
    @Inject(getConfigToken("tenants")) config: { readonly tenants: TenantSettingsMap },
    context: TenantContext,
  ) {
    this.known = config.tenants;
    this.context = context;
  }

  has(tenantId: string): boolean {
    return Object.hasOwn(this.known, tenantId);
  }

  // peek, not current: a public route has no tenant and takes the defaults.
  current(): TenantSettingsValues {
    const id = this.context.peek();
    return id === undefined ? {} : (this.known[id] ?? {});
  }
}
