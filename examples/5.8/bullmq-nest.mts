// file: examples/5.8/bullmq-nest.mts
// @nestjs/bullmq under Nest 12.8.0 (Section 5.8.9): a @Processor is the consumer, an
// @InjectQueue queue the producer, and app.close() waits for the job that is running.
// REDIS_PORT is set by probe-bullmq.sh. Output is a recorded order; no clock is read.
import "reflect-metadata";
import { BullModule, InjectQueue, Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Job, Queue } from "bullmq";
import { setImmediate as tick } from "node:timers/promises";

const connection = { host: "127.0.0.1", port: Number(process.env["REDIS_PORT"]) };
const QUEUE = `imports-${process.pid}`;
const events: string[] = [];
let release: () => void = () => undefined;
const gate = new Promise<void>((resolve) => { release = resolve; });
let started: () => void = () => undefined;
const running = new Promise<void>((resolve) => { started = resolve; });

@Processor(QUEUE, { concurrency: 2 })
class ImportProcessor extends WorkerHost {
  async process(job: Job<{ tenant: string }>): Promise<string> {
    events.push(`job ${job.name} started, tenant ${job.data.tenant}`);
    started();
    await gate;
    events.push(`job ${job.name} finished`);
    return "stored";
  }
}

@Injectable()
class Producer {
  readonly queue: Queue;
  constructor(@InjectQueue(QUEUE) queue: Queue) {
    this.queue = queue;
  }
}

@Module({
  imports: [
    BullModule.forRoot({ connection }),
    BullModule.registerQueue({ name: QUEUE }),
  ],
  providers: [ImportProcessor, Producer],
})
class AppModule {}

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const { queue } = app.get(Producer);
const job = await queue.add("import", { tenant: "t-acme" });
await running;
events.push("app.close() called");
const closing = app.close().then(() => { events.push("app.close() resolved"); });
for (let turn = 0; turn < 20; turn += 1) await tick(); // time for a close that skips
const early = events.includes("app.close() resolved");
events.push(`close settled while the job was held: ${early}`);
events.push("release()");
release();
await closing;
console.log(events.join("\n"));
console.log(`job id is a string: ${typeof job.id === "string"}`);
