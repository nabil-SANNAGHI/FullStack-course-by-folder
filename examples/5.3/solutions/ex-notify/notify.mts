// file: examples/5.3/solutions/ex-notify/notify.mts
// Solution of examples/5.3/exercises/ex-notify/notify.mts.
import { Injectable, Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";

export const sent: string[] = [];

@Injectable()
export class NotificationService {
  send(to: string): string {
    sent.push(to);
    return `sent to ${to}`;
  }
}

@Module({ providers: [NotificationService], exports: [NotificationService] })
export class NotificationModule {}

@Injectable()
export class ReportService {
  readonly notifier: NotificationService;
  constructor(notifier: NotificationService) {
    this.notifier = notifier;
  }
  run(): string {
    return `report: ${this.notifier.send("ana")}`;
  }
}

@Module({ imports: [NotificationModule], providers: [ReportService] })
export class ReportModule {}

export async function reportWithFake(): Promise<string> {
  const moduleRef = await Test.createTestingModule({ imports: [ReportModule] })
    .overrideProvider(NotificationService)
    .useValue({ send: () => "fake" })
    .compile();
  try {
    return moduleRef.get(ReportService).run();
  } finally {
    await moduleRef.close();
  }
}
