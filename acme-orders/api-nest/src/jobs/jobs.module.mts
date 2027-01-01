// file: acme-orders/api-nest/src/jobs/jobs.module.mts
// Everything that runs outside a request (Chapter 5.8): the queue, the lock, the import
// routes and their processor, the receipt processor, the nightly export and the event
// listener. The host chooses the lock; the queue closes first when the app closes
// (Section 5.8.10). ScheduleModule.forRoot() is imported here and nowhere else (Section
// 5.8.6).
import { DatabaseSync } from "node:sqlite";
import { Inject, Injectable, Module } from "@nestjs/common";
import type { DynamicModule, OnModuleDestroy } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { OrdersModule } from "../orders/orders.module.mts";
import { EXPORT_DIR, JOB_LOCK, JOB_QUEUE } from "../tokens.mts";
import { ImportProcessor } from "./import.processor.mts";
import { ImportsController } from "./imports.controller.mts";
import { ImportsService } from "./imports.service.mts";
import { createMemoryLock, createSqliteLock } from "./job-lock.mts";
import type { JobLock } from "./job-lock.mts";
import type { JobQueue } from "./job-queue.mts";
import { createMemoryQueue } from "./memory-queue.mts";
import type { MemoryQueueOptions } from "./memory-queue.mts";
import { NightlyExport } from "./nightly-export.mts";
import { OrderStoredListener } from "./order-stored.listener.mts";
import { ReceiptProcessor } from "./receipt.processor.mts";

export interface JobsOptions {
  readonly queue?: Partial<MemoryQueueOptions>;
  readonly lockFile?: string; // a SQLite file the instances share; absent: this process
  readonly exportDir?: string; // where the nightly export writes; absent: it only counts
}

const LOCK_DB = Symbol("LOCK_DB");

// Closes in onModuleDestroy: Nest destroys a module before the modules it uses, so the
// queue stops before the data module closes its database.
@Injectable()
export class JobsCloser implements OnModuleDestroy {
  readonly queue: JobQueue;
  readonly lockDb: DatabaseSync | undefined;

  constructor(
    @Inject(JOB_QUEUE) queue: JobQueue,
    @Inject(LOCK_DB) lockDb: DatabaseSync | undefined,
  ) {
    this.queue = queue;
    this.lockDb = lockDb;
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
    if (this.lockDb?.isOpen === true) this.lockDb.close();
  }
}

@Module({})
export class JobsModule {
  static register(options: JobsOptions = {}): DynamicModule {
    return {
      module: JobsModule,
      imports: [ScheduleModule.forRoot(), OrdersModule],
      controllers: [ImportsController],
      providers: [
        {
          provide: JOB_QUEUE,
          useFactory: (): JobQueue => createMemoryQueue({
            concurrency: 2, attempts: 3, baseDelayMs: 100, maxDelayMs: 2_000,
            ...options.queue,
          }),
        },
        {
          provide: LOCK_DB,
          useFactory: (): DatabaseSync | undefined =>
            options.lockFile === undefined
              ? undefined : new DatabaseSync(options.lockFile, { timeout: 2_000 }),
        },
        {
          provide: JOB_LOCK,
          inject: [LOCK_DB],
          useFactory: (db: DatabaseSync | undefined): JobLock =>
            db === undefined ? createMemoryLock() : createSqliteLock(db),
        },
        { provide: EXPORT_DIR, useValue: options.exportDir },
        JobsCloser,
        ImportsService,
        ImportProcessor,
        ReceiptProcessor,
        NightlyExport,
        OrderStoredListener,
      ],
      exports: [JOB_QUEUE, JOB_LOCK, NightlyExport],
    };
  }
}
