// file: examples/5.8/solutions/ex-replay/replay.mts
// Solution of examples/5.8/exercises/ex-replay/replay.mts: a replay of a finished import
// is `200` with the outcome; one still in flight stays `202`.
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

export async function acceptImport(
  imports: Imports,
  key: string,
  body: ImportBodyDto,
  res: Reply,
): Promise<Accepted> {
  const { id, replayed } = await imports.submit(key, body);
  res.location(`/imports/${id}`);
  if (!replayed) {
    res.status(202);
    return { id, status: "queued" };
  }
  res.set("idempotent-replayed", "true");
  const view = await imports.status(id);
  if (view?.status === "succeeded") {
    res.status(200);
    const { stored } = view;
    return { id, status: view.status, ...(stored === undefined ? {} : { stored }) };
  }
  if (view?.status === "failed") {
    res.status(200);
    const { error } = view;
    return { id, status: view.status, ...(error === undefined ? {} : { error }) };
  }
  res.status(202);
  return { id, status: view?.status ?? "queued" };
}
