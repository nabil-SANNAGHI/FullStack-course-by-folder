// file: acme-orders/api-nest/src/jobs/imports.dto.mts
// The wire shapes of the import routes. The rows are checked here for shape only (an
// array of objects); each row is checked as a supplier order by the job itself, because
// a job's data is a trust boundary too (Section 5.8.8).
import * as z from "zod";

export const importBody = z.object({
  rows: z.array(z.record(z.string(), z.unknown())).min(1).max(1000),
});

// An Idempotency-Key: the client's own text, short and plain, so it is safe to log.
export const idempotencyKey = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/,
  "Idempotency-Key must be 8 to 64 letters, digits, - or _");

export type ImportBodyDto = z.output<typeof importBody>;

export type ImportStatus = "queued" | "running" | "succeeded" | "failed";

export interface ImportView {
  readonly id: string;
  readonly status: ImportStatus;
  readonly attempts: number;
  readonly stored?: number;
  readonly error?: string;
}
