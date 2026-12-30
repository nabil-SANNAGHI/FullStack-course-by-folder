// file: examples/5.3/exercises/ex-notify/notify.mts
// Exercise: a provider that is not exported, then a test with overrideProvider
// (Sections 5.3.6 and 5.3.10).
import { Injectable, Module } from "@nestjs/common";

export const sent: string[] = [];

@Injectable()
export class NotificationService {
  send(to: string): string {
    sent.push(to);
    return `sent to ${to}`;
  }
}

// 1. Boot ReportModule and read the message. 2. Fix the module, not the service.
@Module({ providers: [NotificationService] })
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

// 3. With the testing module (import { Test } from "@nestjs/testing"): replace
//    NotificationService by a fake whose send() answers "fake", and return
//    ReportService.run(). The real service must not run.
export async function reportWithFake(): Promise<string> {
  return "TODO";
}
