// file: examples/1.11/derive-from-function.mts
function revealType<T>(): void {}

type Order = { id: string; total: number };

async function loadOrder(id: string, withLines: boolean): Promise<Order> {
  return { id, total: withLines ? 3000 : 1800 };
}

// Both types are derived from the function, so they cannot drift from it.
type LoadArgs = Parameters<typeof loadOrder>;
type Loaded = Awaited<ReturnType<typeof loadOrder>>;

revealType<ReturnType<typeof loadOrder>>();
revealType<LoadArgs>();
revealType<Loaded>();

// A saved argument list: a job queue could store it and call the function later.
const job: LoadArgs = ["A-1", true];
const order: Loaded = await loadOrder(...job);
console.log(order);
