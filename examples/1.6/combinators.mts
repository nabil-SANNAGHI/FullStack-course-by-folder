// file: examples/1.6/combinators.mts
const ok = (value: number): Promise<number> => Promise.resolve(value);
const fail = (label: string): Promise<number> => Promise.reject(new Error(label));

async function main(): Promise<void> {
  // all: every value, in input order; rejects at the first rejection
  console.log("all", await Promise.all([ok(1), ok(2)]));
  await Promise.all([ok(1), fail("x")]).catch((reason: unknown) => {
    console.log("all rejected", String(reason));
  });

  // allSettled: always fulfills, one { status, value } or { status, reason } per input
  const settled = await Promise.allSettled([ok(1), fail("y")]);
  // after the status check, TypeScript knows which of the two shapes r is (Chapter 1.10)
  console.log(settled.map((r) => (r.status === "fulfilled" ? r.value : `${r.reason}`)));

  // race: settles like the first input to settle (ok(7) beats the 50 ms timer)
  const slow = new Promise<number>((resolve) => setTimeout(() => resolve(0), 50));
  console.log("race", await Promise.race([ok(7), slow]));

  // any: the first fulfillment; an AggregateError (Chapter 1.7) if every input rejects
  console.log("any", await Promise.any([fail("a"), ok(3)]));
  await Promise.any([fail("a"), fail("b")]).catch((reason: unknown) => {
    console.log("any", String(reason));
    if (reason instanceof AggregateError) console.log(reason.errors.map(String));
  });

  // withResolvers: a promise plus the functions that settle it, usable from outside
  const gate = Promise.withResolvers<string>();
  gate.promise.then((value) => console.log("withResolvers", value));
  gate.resolve("done"); // settled by code that is not inside an executor

  // try: calls the function now; a synchronous throw becomes a rejection
  await Promise.try(() => {
    throw new Error("sync throw");
  }).catch((reason: unknown) => console.log("try", String(reason)));
  console.log("try args", await Promise.try((a: number, b: number) => a + b, 2, 3));
}

main();
