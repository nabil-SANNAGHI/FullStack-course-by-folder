// file: examples/5.9/exercises/equivalence-driver.mjs
// Usage: node equivalence-driver.mjs envelope|retry|dedupe <module .mts>
// Section 5.9.14: runs 300 seeded random sequences against a solution and prints one
// line per sequence. probe-exercise-survivors.sh runs it on the solution and on a mutant
// and compares the two outputs: identical lines mean no input told them apart.
const [kind, file] = process.argv.slice(2);
const mod = await import(file);
let seed = 12345;
const next = (n) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor((seed / 2147483648) * n);
};
const pick = (list) => list[next(list.length)];
const text = (value) => {
  try { return JSON.stringify(value, (_, v) => (v === undefined ? "undefined" : v)); }
  catch { return String(value); }
};

// a message of the shapes a wire can carry (JSON: no undefined, no functions), and some
// an in-process caller could build
function envelopeRun() {
  const metas = [undefined, null, "acme", 5, true, [], [1], {},
    { v: pick([undefined, 1, 2, "1"]), tenant: pick([undefined, "acme", ""]),
      requestId: pick([undefined, "r", 5]) }];
  const messages = [null, undefined, "x", 7, {}, { payload: 1 },
    { meta: pick(metas), payload: pick([undefined, 1, "p"]) }];
  const message = pick(messages);
  try { return `opened ${text(mod.openEnvelope(message))}`; } catch (error) {
    return `threw ${error.code ?? error.name}`;
  }
}

async function retryRun() {
  const attempts = 1 + next(6);
  const plan = Array.from({ length: 7 }, () => pick(["ok", "retry", "fatal"]));
  const trace = [];
  const retryable = Object.assign(new Error("r"), { retryable: true });
  const fatal = Object.assign(new Error("f"), { retryable: false });
  try {
    const out = await mod.callWithRetry(async (attempt) => {
      trace.push(`try ${attempt}`);
      const step = plan[attempt - 1];
      if (step === "retry") throw retryable;
      if (step === "fatal") throw fatal;
      return "ok";
    }, { attempts, baseDelayMs: 3, wait: async (ms) => { trace.push(`wait ${ms}`); } });
    trace.push(`result ${out}`);
  } catch (error) {
    trace.push(`threw ${error.message}`);
  }
  return trace.join("; ");
}

async function dedupeRun() {
  const maxSeen = 1 + next(3);
  const trace = [];
  const pending = []; // calls the handler holds: { id, done(ok) }
  const consumer = mod.createConsumer((event) => new Promise((resolve, reject) => {
    const done = (ok) => (ok ? resolve() : reject(new Error("x")));
    pending.push({ id: event.eventId, done });
  }), { maxSeen });
  const calls = [];
  for (let step = 0; step < 14; step += 1) {
    const op = next(3);
    if (op === 0) {
      const id = pick(["a", "b", "c", "d", "e"]);
      calls.push(consumer.consume({ eventId: id }).then(
        (v) => trace.push(`${id} ${v}`), () => trace.push(`${id} failed`)));
    } else if (op === 1 && pending.length > 0) {
      const call = pending.splice(next(pending.length), 1)[0];
      call.done(next(4) !== 0);
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  for (const call of pending.splice(0)) call.done(true);
  await Promise.all(calls);
  return trace.join("; ");
}

for (let sequence = 0; sequence < 300; sequence += 1) {
  const line = kind === "envelope" ? envelopeRun()
    : kind === "retry" ? await retryRun() : await dedupeRun();
  console.log(`${sequence}: ${line}`);
}
