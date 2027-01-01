// file: examples/5.2/exercises/ex-midstream/midstream-test.mts
// Exercise 6 (Sections 5.2.3, 5.2.9): write the test, not the app. `start()` boots an
// app whose GET /orders/export sends one line and then fails, and gives you its
// address, the rows its logger wrote (parsed JSON objects, appended as they happen)
// and a way to close it. provesMidstream(start) must resolve true only when ALL of
// this holds, and false for an app that breaks one part: the client got status 200 and
// one line, then the body ended in an error (the socket was destroyed); no second
// answer is in the body; exactly one row has msg "request failed", and it has level
// "error", code "INTERNAL" and the request id you sent. Today it always says true.
export interface Target {
  readonly url: string;
  readonly rows: Record<string, unknown>[];
  close(): Promise<void>;
}

export async function provesMidstream(start: () => Promise<Target>): Promise<boolean> {
  const target = await start();
  try {
    return true;
  } finally {
    await target.close();
  }
}
