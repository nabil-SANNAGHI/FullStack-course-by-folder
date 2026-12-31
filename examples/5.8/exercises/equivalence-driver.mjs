// file: examples/5.8/exercises/equivalence-driver.mjs
// Usage: node equivalence-driver.mjs priority|renew|nan <compiled module .mjs>
// Section 5.8.14: runs 300 seeded random sequences against a compiled solution and
// prints one line per sequence. probe-exercise-survivors.sh runs it on the solution and
// on a mutant and compares the two outputs: identical lines mean no input told them apart.
const [kind, file] = process.argv.slice(2);
const mod = await import(file);
let seed = 12345;
const next = (n) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor((seed / 2147483648) * n);
};

async function priorityRun(values) {
  const queue = mod.createPriorityQueue(
    { concurrency: 1, attempts: 1, baseDelayMs: 1, maxDelayMs: 1 });
  let open = () => {};
  const opened = new Promise((resolve) => { open = resolve; });
  let started = () => {};
  const hasStarted = new Promise((resolve) => { started = resolve; });
  const ran = [];
  queue.process("hold", async (job) => { started(); await opened; ran.push(job.id); });
  queue.process("work", async (job) => { ran.push(job.id); });
  await queue.add("hold", {}, { jobId: "h" });
  await hasStarted;
  const count = 2 + next(8);
  for (let i = 0; i < count; i += 1) {
    const priority = values[next(values.length)];
    await queue.add("work", {}, priority === undefined
      ? { jobId: `j${i}` } : { jobId: `j${i}`, priority });
  }
  open();
  await queue.drain();
  return ran.join();
}

async function renewRun() {
  const clock = { t: 0 };
  const lock = mod.createRenewableLock(() => clock.t);
  const leases = [];
  const trace = [];
  for (let step = 0; step < 14; step += 1) {
    const op = next(4);
    if (op === 0) {
      const name = next(2) === 0 ? "a" : "b";
      const lease = await lock.acquire(name, 1 + next(15));
      leases.push(lease);
      trace.push(`acquire ${name}: ${lease === undefined ? "no" : "yes"}`);
    } else if (op === 1 && leases.length > 0) {
      const i = next(leases.length);
      trace.push(`renew ${i}: ${await leases[i]?.renew(1 + next(15))}`);
    } else if (op === 2 && leases.length > 0) {
      const i = next(leases.length);
      await leases[i]?.release();
      trace.push(`release ${i}`);
    } else {
      clock.t += 1 + next(8);
      trace.push(`clock ${clock.t}`);
    }
  }
  return trace.join("; ");
}

for (let sequence = 0; sequence < 300; sequence += 1) {
  const line = kind === "renew" ? await renewRun()
    : await priorityRun(kind === "nan" ? [undefined, Number.NaN, 0, 1]
      : [undefined, -2, -1, 0, 1, 2]);
  console.log(`${sequence}: ${line}`);
}
