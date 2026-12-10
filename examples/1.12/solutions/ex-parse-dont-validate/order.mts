// file: examples/1.12/solutions/ex-parse-dont-validate/order.mts
// Solution of Challenge 2 (Section 1.12.15): parse once, no cast. Silent: the demo prints.
import * as z from "zod";

const orderSchema = z.object({ id: z.string().min(1), quantity: z.int().positive() });

export type Order = z.infer<typeof orderSchema>;
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export class ValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(issues.join("; "));
    this.name = "ValidationError";
    this.issues = issues;
  }
}

export function parseOrder(input: unknown): Result<Order, ValidationError> {
  const parsed = orderSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data };
  const issues = parsed.error.issues.map(
    (issue) => `${issue.path.join(".")}: ${issue.message}`,
  );
  return { ok: false, error: new ValidationError(issues) };
}

export function ship(order: Order): string {
  return `shipped ${order.id} x${order.quantity}`;
}

export function shipInput(input: unknown): string {
  const parsed = parseOrder(input);
  if (!parsed.ok) return `rejected: ${parsed.error.message}`;
  return ship(parsed.value);
}
