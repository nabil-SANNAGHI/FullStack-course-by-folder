// file: examples/5.8/exercises/ex-replay/replay.mts
// Exercise: the answer to a replayed import (Section 5.8.8). The body of the controller's
// POST /imports as a function over two small interfaces, so a check can fake them.
import type {
  ImportBodyDto, ImportStatus, ImportView,
} from "../../../../acme-orders/api-nest/src/jobs/imports.dto.mts";

// The two methods of `ImportsService` this exercise uses.
export interface Imports {
  submit(key: string, body: ImportBodyDto): Promise<{ id: string; replayed: boolean }>;
  status(id: string): Promise<ImportView | undefined>;
}

// The three methods of the Express response this exercise uses.
export interface Reply {
  status(code: number): unknown;
  location(url: string): unknown;
  set(name: string, value: string): unknown;
}

export interface Accepted {
  readonly id: string;
  readonly status: ImportStatus;
  readonly stored?: number;
  readonly error?: string;
}

// 1. A new import is answered `202` with `{ id, status: "queued" }`; keep that. A
//    replay (`replayed` is true) is answered with what the job is now, read with
//    `imports.status(id)`: a succeeded job gives `200` and `{ id, status, stored }`;
//    a failed job gives `200` and `{ id, status, error }`; a job still queued or
//    running gives `202` and `{ id, status }`; a job that cannot be found (the
//    claim was given back, Section 5.8.8) gives `202` and `status: "queued"`. Every
//    answer has the `Location` header; a replay also has `idempotent-replayed: true`.
//    A new import never reads the status. Set the status code exactly once.
export async function acceptImport(
  imports: Imports,
  key: string,
  body: ImportBodyDto,
  res: Reply,
): Promise<Accepted> {
  const { id, replayed } = await imports.submit(key, body);
  res.location(`/imports/${id}`);
  if (replayed) res.set("idempotent-replayed", "true");
  res.status(202);
  return { id, status: "queued" };
}
