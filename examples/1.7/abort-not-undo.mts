// file: examples/1.7/abort-not-undo.mts
import { sleep } from "./abortable.mts";

// The fake server finishes what it started; it never sees the client's signal.
function serverCreateOrder(ref: string): void {
  setTimeout(() => console.log(`server: created ${ref}`), 40);
}

async function placeOrder(ref: string, signal: AbortSignal): Promise<void> {
  serverCreateOrder(ref); // the request has reached the server
  await sleep(60, signal); // the client waits for the response
}

async function main(): Promise<void> {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 20); // the client gives up at 20 ms
  try {
    await placeOrder("A-1001", controller.signal);
  } catch (error: unknown) {
    console.log(`client: ${String(error)}`);
  }
}

main();
