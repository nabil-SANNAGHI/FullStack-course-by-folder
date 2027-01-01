// file: acme-orders/api-nest/src/data/transactional.mts
// `@Transactional()` marks a handler whose writes form one unit; the interceptor opens
// the unit around it (Section 5.5.7). The metadata is read with the Reflector
// (Section 5.5.5), as @Public() and @Roles() are.
import { Injectable, SetMetadata } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { from, lastValueFrom } from "rxjs";
import type { Observable } from "rxjs";
import { TransactionManager } from "./transaction.mts";

export const TRANSACTIONAL = "acme:transactional";
export const Transactional = () => SetMetadata(TRANSACTIONAL, true);

@Injectable()
export class TransactionInterceptor implements NestInterceptor {
  readonly manager: TransactionManager;
  readonly reflector: Reflector;

  constructor(manager: TransactionManager, reflector: Reflector) {
    this.manager = manager;
    this.reflector = reflector;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const marked = this.reflector.getAllAndOverride<boolean | undefined>(
      TRANSACTIONAL, [context.getHandler(), context.getClass()]);
    if (marked !== true) return next.handle();
    return from(this.manager.run(() => lastValueFrom(next.handle())));
  }
}
