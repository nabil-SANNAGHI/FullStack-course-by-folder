// file: examples/5.2/layers/orders/service.mts
// The service: the rule, in plain functions over plain values. No Express types.
import { AppError } from "../app-error-cut.mts";
import { find, save } from "./repository.mts";
import type { Order } from "./repository.mts";

export const MAX_QTY = 100;

export function place(order: Order): Order {
  if (order.qty > MAX_QTY) {
    throw new AppError("INVALID_INPUT", `qty above ${MAX_QTY}`); // never an HttpError
  }
  save(order);
  return order;
}

export function get(ref: string): Order | undefined {
  return find(ref);
}
