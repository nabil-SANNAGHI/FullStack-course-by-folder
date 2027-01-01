// file: examples/5.8/exercises/ex-failed-page/check-failed-page.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-failed-page. The queue is a
// stub whose `failed()` returns a list the check changes between pages.
import type {
  JobInfo, JobQueue,
} from "../../../../acme-orders/api-nest/src/jobs/job-queue.mts";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./failed-page.mts");
const { failedPage } = await load<Exercise>(import.meta.dirname, "failed-page.mjs");

const failedJob = (id: string): JobInfo => ({
  id, name: "import-orders", data: {}, state: "failed", attempts: 1,
  failedReason: "boom",
});
const ids = (list: readonly JobInfo[]): string => list.map((job) => job.id).join();
function stub(list: JobInfo[]): Pick<JobQueue, "failed"> {
  return { failed: async () => [...list] };
}
const five = ["f1", "f2", "f3", "f4", "f5"].map(failedJob);

// Pages of `limit` from the start to the end; the cursor of each is read from the page.
async function walk(queue: Pick<JobQueue, "failed">, limit: number) {
  const pages: string[] = [];
  let after: string | undefined;
  for (let turn = 0; turn < 20; turn += 1) {
    const page = await failedPage(queue, limit, after);
    pages.push(`${ids(page.items)}${"next" in page ? `>${page.next}` : ""}`);
    if (page.next === undefined) break;
    after = page.next;
  }
  return pages.join(" | ");
}
const invalid = (work: Promise<unknown>): Promise<boolean> =>
  work.then(() => false, (error: unknown) =>
    (error as { code?: string }).code === "INVALID_INPUT");

await test("the first page has `limit` jobs and the cursor of its last", async () => {
  const page = await failedPage(stub(five), 2);
  return ids(page.items) === "f1,f2" && page.next === "f2";
});

await test("the cursor walks the list; the last page has no `next` key", async () =>
  (await walk(stub(five), 2)) === "f1,f2>f2 | f3,f4>f4 | f5");

await test("a page that ends exactly at the last job has no `next`", async () =>
  (await walk(stub(five.slice(0, 4)), 2)) === "f1,f2>f2 | f3,f4");

await test("a limit larger than the list gives every job and no `next`", async () => {
  const page = await failedPage(stub(five.slice(0, 3)), 100);
  return ids(page.items) === "f1,f2,f3" && !("next" in page);
});

await test("an empty list gives an empty page", async () => {
  const page = await failedPage(stub([]), 10);
  return page.items.length === 0 && !("next" in page);
});

await test("the order is the order of failed(), not the order of the ids", async () => {
  const list = ["f3", "f1", "f2"].map(failedJob);
  return (await walk(stub(list), 2)) === "f3,f1>f1 | f2";
});

await test("the cursor is an id: a job that fails earlier does not shift a page",
  async () => {
    const list = ["f1", "f2", "f3", "f4"].map(failedJob);
    const first = await failedPage(stub(list), 2);
    const later = [failedJob("f0"), ...list]; // f0 failed late, but is listed first
    const second = await failedPage(stub(later), 2, first.next);
    return ids(second.items) === "f3,f4" && !("next" in second);
  });

await test("the cursor of the last job gives an empty page", async () => {
  const page = await failedPage(stub(five), 2, "f5");
  return page.items.length === 0 && !("next" in page);
});

await test("a limit that is not a whole number from 1 to 100 is INVALID_INPUT",
  async () => {
    const queue = stub(five);
    const bad = [0, 101, 1.5, Number.NaN, -1];
    const all = await Promise.all(bad.map((n) => invalid(failedPage(queue, n))));
    const edges = [await failedPage(queue, 1), await failedPage(queue, 100)];
    return all.every(Boolean) && edges[0]?.items.length === 1
      && edges[1]?.items.length === 5;
  });

await test("a cursor that names no failed job is INVALID_INPUT", async () =>
  invalid(failedPage(stub(five), 2, "f9")));

finish("the failed jobs are paged by an id cursor",
  "ex-failed-page: page the failed jobs with a cursor");
