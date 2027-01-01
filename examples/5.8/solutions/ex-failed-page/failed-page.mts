// file: examples/5.8/solutions/ex-failed-page/failed-page.mts
// Solution of examples/5.8/exercises/ex-failed-page/failed-page.mts: the cursor is the
// id of the last job on the page.
import { AppError } from "../../../../acme-orders/src/index.mts";
import type {
  JobInfo, JobQueue,
} from "../../../../acme-orders/api-nest/src/jobs/job-queue.mts";

export interface FailedPage {
  readonly items: readonly JobInfo[];
  readonly next?: string; // the cursor of the next page; left out on the last page
}

export async function failedPage(
  queue: Pick<JobQueue, "failed">,
  limit: number,
  after?: string,
): Promise<FailedPage> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError("INVALID_INPUT", "limit is a whole number from 1 to 100");
  }
  const all = await queue.failed();
  let start = 0;
  if (after !== undefined) {
    const at = all.findIndex((job) => job.id === after);
    if (at === -1) throw new AppError("INVALID_INPUT", `no failed job ${after}`);
    start = at + 1;
  }
  const items = all.slice(start, start + limit);
  const last = items.at(-1);
  return last !== undefined && start + limit < all.length
    ? { items, next: last.id }
    : { items };
}
