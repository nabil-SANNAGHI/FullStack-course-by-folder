// file: acme-orders/api-nest/src/jobs/job-queue.mts
// The job queue port (Section 5.8.2): what the feature may ask of a queue, whatever
// holds the jobs. The producer adds a job; the consumer registers a handler by name.
export type JobState = "waiting" | "active" | "completed" | "failed";

export interface Job<D = unknown> {
  readonly id: string;
  readonly name: string;
  readonly data: D;
}

// A job as the queue reports it: its state, how many tries it has had, and the outcome.
export interface JobInfo<D = unknown> extends Job<D> {
  readonly state: JobState;
  readonly attempts: number;
  readonly result?: unknown;
  readonly failedReason?: string;
}

export interface AddOptions {
  // a second add with the same id creates nothing and returns the first job
  readonly jobId?: string;
}

export type JobHandler<D = unknown> = (job: Job<D>) => Promise<unknown>;

export interface JobQueue {
  add<D>(name: string, data: D, options?: AddOptions): Promise<JobInfo<D>>;
  process<D>(name: string, handler: JobHandler<D>): void;
  get(id: string): Promise<JobInfo | undefined>;
  failed(): Promise<readonly JobInfo[]>;
  // resolves when nothing is waiting and nothing is running
  drain(): Promise<void>;
  // stops taking jobs, ends the waits between tries, and resolves when running ones end
  close(): Promise<void>;
}
