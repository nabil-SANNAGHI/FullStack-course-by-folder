// file: examples/1.7/finally-never.mts
// A wait that never settles keeps its try block suspended: finally never runs.
async function waitForever(): Promise<void> {
  try {
    await new Promise<void>(() => {}); // nothing ever resolves or rejects it
    console.log("forever: never printed");
  } finally {
    console.log("forever: finally"); // never printed either
  }
}

// The same wait, made abortable (Section 1.7.5): the abort settles it.
async function waitUntilAborted(signal: AbortSignal): Promise<void> {
  try {
    await new Promise<void>((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  } finally {
    console.log("abortable: finally");
  }
}

async function main(): Promise<void> {
  waitForever(); // not awaited: awaiting it would suspend main forever too
  const controller = new AbortController();
  setTimeout(() => controller.abort(new Error("gave up after 20 ms")), 20);
  try {
    await waitUntilAborted(controller.signal);
  } catch (error: unknown) {
    console.log(`abortable: ${String(error)}`);
  }
  console.log("main done; nothing else is queued, so Node.js exits");
}

main();
