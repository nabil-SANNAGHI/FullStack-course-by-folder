// file: acme-orders/api-nest/src/tenant/tenant.guard.mts
// The second global guard (Section 5.6.8). BearerGuard has set request.principal; this
// one resolves the tenant from it: never from a header the client chose. An x-tenant-id
// header is allowed only as a claim that must equal the principal's tenant.
import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { IS_PUBLIC } from "../auth/metadata.mts";
import type { GuardedRequest } from "../auth/bearer.guard.mts";
import { TenantContext } from "./tenant-context.mts";
import { TenantSettings } from "./tenant-settings.mts";

@Injectable()
export class TenantGuard implements CanActivate {
  readonly reflector: Reflector;
  readonly context: TenantContext;
  readonly settings: TenantSettings;

  constructor(reflector: Reflector, context: TenantContext, settings: TenantSettings) {
    this.reflector = reflector;
    this.context = context;
    this.settings = settings;
  }

  canActivate(context: ExecutionContext): boolean {
    const where = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<GuardedRequest>();
    const tenantId = request.principal?.tenantId;
    if (tenantId === undefined) {
      throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });
    }
    if (!this.settings.has(tenantId)) {
      throw new ForbiddenException({ error: { code: "TENANT_DISABLED" } });
    }
    this.context.resolve(tenantId);
    const claimed = request.headers["x-tenant-id"];
    if (claimed !== undefined && claimed !== tenantId) {
      throw new ForbiddenException({ error: { code: "TENANT_MISMATCH" } });
    }
    return true;
  }
}
