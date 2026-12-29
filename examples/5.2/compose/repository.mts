// file: examples/5.2/compose/repository.mts
// The repository as a contract, and two implementations: a fake that keeps orders in
// memory, and one that keeps them in a JSON file. Neither is created at module level.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export interface Order {
  readonly ref: string;
  readonly qty: number;
}

export interface Repository {
  find(ref: string): Order | undefined;
  save(order: Order): void;
}

export function memoryRepository(seed: readonly Order[] = []): Repository {
  const rows = new Map(seed.map((order) => [order.ref, order]));
  return {
    find: (ref) => rows.get(ref),
    save: (order) => void rows.set(order.ref, order),
  };
}

export function fileRepository(path: string): Repository {
  const read = (): Order[] =>
    existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Order[]) : [];
  return {
    find: (ref) => read().find((order) => order.ref === ref),
    save: (order) => {
      const rest = read().filter((o) => o.ref !== order.ref);
      writeFileSync(path, JSON.stringify([...rest, order]));
    },
  };
}
