// file: examples/5.8/exercises/ex-failed-page/failed-page.mts
// Exercise: a page of failed jobs with a cursor (Sections 5.8.2 and 5.8.3). The port's
// `failed()` returns every failed job; an operator's screen needs pages.
import type {
  JobInfo, JobQueue,
} from "../../../../acme-orders/api-nest/src/jobs/job-queue.mts";

export interface FailedPage {
  readonly items: readonly JobInfo[];
  readonly next?: string; // the cursor of the next page; left out on the last page
}

// 1. Return up to `limit` failed jobs in the order `queue.failed()` lists them,
//    starting after the job whose id is `after` (the first page when `after` is
//    left out). `next` is the id of the last job of the page, and only when more
//    jobs follow it (a page that ends exactly at the last job has no `next`).
//    A cursor is an id, not a number, so a job that fails meanwhile never shifts a
//    page. Throw `AppError("INVALID_INPUT", ...)` (Section 1.7.2) for a `limit` that
//    is not a whole number from 1 to 100, and for an `after` that names no failed job.
export async function failedPage(
  queue: Pick<JobQueue, "failed">,
  limit: number,
  after?: string,
): Promise<FailedPage> {
  void limit;
  void after;
  return { items: await queue.failed() };
}
