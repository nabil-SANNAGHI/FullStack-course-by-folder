// file: examples/1.6/solutions/ex-send-all.mts
// Solution to "Guided: send confirmations" (Section 1.6.10), from the starter
// examples/1.6/exercises/ex-send-all.mts. The sender is injected so tests can watch it.

export interface Confirmation {
  readonly orderId: string;
  readonly email: string;
}

export type Send = (confirmation: Confirmation) => Promise<void>;

// Sequential: each send starts after the previous one has finished.
export async function sendAllSequential(
  confirmations: readonly Confirmation[],
  send: Send,
): Promise<number> {
  let sent = 0;
  for (const confirmation of confirmations) {
    await send(confirmation); // for...of waits here; forEach would not
    sent += 1;
  }
  return sent;
}

// Parallel: start every send, then wait until all of them have finished.
export async function sendAllParallel(
  confirmations: readonly Confirmation[],
  send: Send,
): Promise<number> {
  await Promise.all(confirmations.map((confirmation) => send(confirmation)));
  return confirmations.length; // Promise.all fulfilled, so every send finished
}
