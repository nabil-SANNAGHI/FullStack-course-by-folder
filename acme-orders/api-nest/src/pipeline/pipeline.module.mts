// file: acme-orders/api-nest/src/pipeline/pipeline.module.mts
// The global bindings of the app, in one place (Section 5.5.10). A provider under an
// APP_* token applies to every route although it is declared here, and Nest builds it
// with injection. The guard is bound by `useExisting`, so a test can replace it with
// overrideProvider(BearerGuard); overrideGuard cannot replace an APP_GUARD useClass.
// Order inside a token is the order of this list: the first interceptor is outermost.
import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { getConfigToken } from "@nestjs/config";
import { BearerGuard } from "../auth/bearer.guard.mts";
import { TransactionInterceptor } from "../data/transactional.mts";
import { TenantGuard } from "../tenant/tenant.guard.mts";
import { TenantModule } from "../tenant/tenant.module.mts";
import { HANDLER_TIMEOUT_MS } from "../tokens.mts";
import { AppExceptionFilter } from "./app-exception.filter.mts";
import { ContractPipe } from "./contract-pipe.mts";
import { LoggingInterceptor } from "./logging.interceptor.mts";
import { TimeoutInterceptor } from "./timeout.interceptor.mts";

@Module({
  imports: [TenantModule],
  providers: [
    BearerGuard,
    TenantGuard,
    {
      provide: HANDLER_TIMEOUT_MS,
      inject: [getConfigToken("nest")],
      useFactory: (nest: { readonly handlerTimeoutMs: number }) => nest.handlerTimeoutMs,
    },
    { provide: APP_GUARD, useExisting: BearerGuard },
    { provide: APP_GUARD, useExisting: TenantGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    // outside the timeout: a handler that outlives its 503 finds its unit ended
    // (Section 5.7.8), so its late write is refused, not stored
    { provide: APP_INTERCEPTOR, useClass: TransactionInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_PIPE, useClass: ContractPipe },
    { provide: APP_FILTER, useClass: AppExceptionFilter },
  ],
})
export class PipelineModule {}
