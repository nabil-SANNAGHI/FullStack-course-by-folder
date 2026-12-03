// file: examples/1.7/cheat-sheet.mts
// Chapter 1.7 on one page. Run: node examples/1.7/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

// A promise that fulfills after ms milliseconds (copied from Chapter 1.6).
function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

// 1. Throw Error objects, never strings: each class sets a name, a stable code for
//    code to check (the message is for humans), and the cause when it wraps an error.
type ErrorCode = "INVALID_INPUT" | "SUPPLIER_DOWN";

class AppError extends Error {
  name = "AppError";
  readonly code: ErrorCode;
  readonly retryable: boolean; // may trying again help?

  constructor(
    message: string,
    code: ErrorCode,
    retryable: boolean,
    options?: ErrorOptions,
  ) {
    super(message, options); // options: { cause }
    this.code = code;
    this.retryable = retryable;
  }
}

class ValidationError extends AppError {
  name = "ValidationError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, "INVALID_INPUT", false, options); // bad input: retrying cannot help
  }
}

function wrapWithCause(): void {
  try {
    JSON.parse("{bad json");
  } catch (error: unknown) {
    const wrapped = new ValidationError("supplier sent bad JSON", { cause: error });
    const fromParser = wrapped.cause instanceof SyntaxError;
    console.log(`${String(wrapped)} | ${wrapped.code} | cause kept: ${fromParser}`);
  }
}

// 2. Catch only what you can handle and rethrow the rest. A catch variable is
//    unknown (anything can be thrown): check it with instanceof before using it.
function parseQuantity(text: string): number {
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ValidationError(`bad quantity "${text}"`);
  }
  return quantity;
}

function quantityOrZero(read: () => number): number {
  try {
    return read();
  } catch (error: unknown) {
    if (error instanceof ValidationError) return 0; // expected: handled here
    throw error; // a bug or an outage: not ours to hide
  }
}

function catchNarrowly(): void {
  console.log("handled:", quantityOrZero(() => parseQuantity("-1")));
  try {
    quantityOrZero(() => {
      throw new TypeError("bug in the caller");
    });
  } catch (error: unknown) {
    console.log("rethrown:", String(error));
  }
}

// 3. finally runs on every exit (return or throw). Never return or throw inside
//    it: that replaces the function's result or error.
function finallyRuns(): void {
  let cleanups = 0;
  function save(fail: boolean): string {
    try {
      if (fail) throw new Error("save failed");
      return "saved";
    } finally {
      cleanups += 1; // cleanup only: no return here
    }
  }
  console.log(`${save(false)}, cleanups: ${cleanups}`);
  try {
    save(true);
  } catch (error: unknown) {
    console.log(`${String(error)}, cleanups: ${cleanups}`);
  }
}

// 4. Write return await inside try and using blocks: a bare return leaves the
//    block at once, so catch misses the rejection and the resource is released early.
async function returnAwait(): Promise<void> {
  const log: string[] = [];
  const lease = (): Disposable => ({ [Symbol.dispose]: () => log.push("released") });
  async function load(): Promise<string> {
    await delay(20);
    log.push("loaded");
    throw new AppError("503 from supplier", "SUPPLIER_DOWN", true);
  }
  async function withoutAwait(): Promise<string> {
    using _lease = lease(); // _: held for its disposal only, never read
    try {
      return load(); // the block ends now; the rejection comes later
    } catch {
      return "fallback";
    }
  }
  async function withAwait(): Promise<string> {
    using _lease = lease();
    try {
      return await load(); // waits here, so catch sees the rejection
    } catch {
      return "fallback";
    }
  }
  console.log("return:", await withoutAwait().catch(String), "|", log.join(" -> "));
  log.length = 0;
  console.log("return await:", await withAwait(), "|", log.join(" -> "));
}

// 5. Return a Result for expected failures the caller must handle; throw for bugs.
//    The | reads "either this shape or that one" (Chapter 1.10).
type QuantityResult =
  | { readonly ok: true; readonly quantity: number }
  | { readonly ok: false; readonly error: ValidationError };

function checkQuantity(text: string): QuantityResult {
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, error: new ValidationError(`bad quantity "${text}"`) };
  }
  return { ok: true, quantity };
}

function results(): void {
  for (const text of ["3", "x"]) {
    const result = checkQuantity(text);
    // after the ok check, TypeScript knows which shape result has
    if (result.ok) console.log(`result: ok ${result.quantity}`);
    else console.log(`result: error ${result.error.message}`);
  }
}

// 6. Cancellation is cooperative: pass the signal down to every wait and remove
//    listeners and timers when done. Aborting stops what follows; it does not
//    undo work already done (page 1 stays imported).
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer); // stop the pending wait
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort); // no listener left behind
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function cancel(): Promise<void> {
  const controller = new AbortController();
  const imported: string[] = [];
  async function importPages(signal: AbortSignal): Promise<void> {
    for (const page of [1, 2, 3]) {
      await sleep(40, signal); // pages finish at 40, 80 and 120 ms
      imported.push(`page ${page}`);
    }
  }
  setTimeout(() => controller.abort(new Error("user cancelled")), 60);
  const outcome = await importPages(controller.signal).catch(String);
  console.log(`cancelled: ${outcome} | imported: ${imported.join(", ")}`);
}

// 7. Retry only transient failures of idempotent work (safe to repeat, or sent with
//    an idempotency key, Chapter 7.3), with capped, jittered backoff, an attempt
//    limit and the signal, so the waits stop on abort.
interface RetryOptions {
  readonly attempts: number; // the most tries, the first one included
  readonly baseMs: number; // the first wait
  readonly maxMs: number; // backoff cap: the longest single wait
  readonly signal: AbortSignal;
  readonly random: () => number; // Math.random in production; fixed here
}

function backoffDelay(retry: number, baseMs: number, maxMs: number): number {
  return Math.min(baseMs * 2 ** (retry - 1), maxMs);
}

function jittered(delayMs: number, random: () => number): number {
  return Math.round(delayMs * (0.5 + random() / 2)); // a factor from 0.5 to 1
}

async function retry(
  load: (attempt: number) => Promise<string>,
  options: RetryOptions,
): Promise<string> {
  const errors: unknown[] = [];
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    options.signal.throwIfAborted(); // no new attempt after an abort
    try {
      return await load(attempt);
    } catch (error: unknown) {
      const retryable = error instanceof AppError && error.retryable;
      if (!retryable || options.signal.aborted) throw error; // permanent: at once
      errors.push(error);
      if (attempt < options.attempts) {
        const waitMs = backoffDelay(attempt, options.baseMs, options.maxMs);
        await sleep(jittered(waitMs, options.random), options.signal);
      }
    }
  }
  throw new AggregateError(errors, `failed ${options.attempts} times`);
}

async function retries(): Promise<void> {
  const signal = new AbortController().signal;
  const options = { attempts: 3, baseMs: 20, maxMs: 1000, signal, random: () => 1 };
  let calls = 0;
  const flaky = async (attempt: number): Promise<string> => {
    calls += 1;
    if (attempt < 3) throw new AppError("503 from supplier", "SUPPLIER_DOWN", true);
    return "page 1";
  };
  console.log(`transient: ${await retry(flaky, options)} after ${calls} calls`);
  calls = 0;
  const invalid = async (): Promise<string> => {
    calls += 1;
    throw new ValidationError("bad page");
  };
  const permanent = await retry(invalid, options).catch(String);
  console.log(`permanent: ${permanent} after ${calls} call`);
  const half = (): number => 0.5;
  const waits = [1, 2, 3, 4, 5].map((n) => jittered(backoffDelay(n, 100, 1000), half));
  console.log(`waits (base 100, cap 1000, random 0.5): ${waits.join(" ")}`);
}

// 8. using and await using release at the end of the block, in reverse order. If the
//    body and a disposal both throw, SuppressedError keeps both errors.
async function releaseOrder(): Promise<void> {
  const log: string[] = [];
  function handle(name: string): Disposable {
    log.push(`open ${name}`);
    return { [Symbol.dispose]: () => log.push(`close ${name}`) };
  }
  {
    using _a = handle("a");
    using _b = handle("b");
  }
  console.log(log.join(" -> "));
  try {
    await using _file = {
      async [Symbol.asyncDispose](): Promise<void> {
        await delay(20);
        throw new Error("close failed");
      },
    };
    throw new Error("save failed");
  } catch (error: unknown) {
    if (error instanceof SuppressedError) {
      // error: the disposal's error; suppressed: the body's error
      console.log(`${String(error.error)} | suppressed: ${String(error.suppressed)}`);
    }
  }
}

async function main(): Promise<void> {
  wrapWithCause();
  catchNarrowly();
  finallyRuns();
  await returnAwait();
  results();
  await cancel();
  await retries();
  await releaseOrder();
}

main(); // a rejection here exits with code 1 (Section 1.6.4)
