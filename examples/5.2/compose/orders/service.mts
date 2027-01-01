// file: examples/5.2/compose/orders/service.mts
// The service of Section 5.2.6, built from the repository it is given.
import { AppError } from "../../layers/app-error-cut.mts";
import type { Order, Repository } from "../repository.mts";

export const MAX_QTY = 100;

export interface Service {
  place(order: Order): Order;
  get(ref: string): Order | undefined;
}

export function createService(repository: Repository): Service {
  return {
    place(order) {
      if (order.qty > MAX_QTY) {
        throw new AppError("INVALID_INPUT", `qty above ${MAX_QTY}`);
      }
      repository.save(order);
      return order;
    },
    get: (ref) => repository.find(ref),
  };
}
