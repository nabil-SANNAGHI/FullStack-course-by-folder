// file: examples/1.7/ignored-signal.mts
import { sleep } from "./abortable.mts";

// Broken: checks the signal once, then waits without it.
async function importBroken(signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  for (let page = 1; page <= 3; page += 1) {
    await new Promise((resolve) => setTimeout(resolve, 40)); // not abortable
    console.log(`broken: page ${page} fetched`);
  }
}

// Fixed: every wait gets the signal.
async function importFixed(signal: AbortSignal): Promise<void> {
  for (let page = 1; page <= 3; page += 1) {
    await sleep(40, signal);
    console.log(`fixed: page ${page} fetched`);
  }
}

async function run(
  label: string,
  importer: (signal: AbortSignal) => Promise<void>,
): Promise<void> {
  const controller = new AbortController();
  setTimeout(() => {
    controller.abort();
    console.log(`${label}: aborted`);
  }, 100);
  try {
    await importer(controller.signal);
    console.log(`${label}: finished`);
  } catch (error: unknown) {
    console.log(`${label}: stopped: ${String(error)}`);
  }
}

async function main(): Promise<void> {
  await run("broken", importBroken);
  await run("fixed", importFixed);
}

main();
