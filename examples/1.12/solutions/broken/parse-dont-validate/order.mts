// file: examples/1.12/solutions/broken/parse-dont-validate/order.mts
// Starter for Challenge 2 (Section 1.12.11). It compiles and runs, but validateOrder
// answers only true or false, so the caller must cast. Silent: the demo prints.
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

export function validateOrder(input: unknown): boolean {
  return orderSchema.safeParse(input).success;
}

export function ship(order: Order): string {
  return `shipped ${order.id} x${order.quantity}`;
}

export function shipIfValid(input: unknown): string {
  if (!validateOrder(input)) return "rejected";
  return ship(input as Order); // the cast the exercise removes
}
