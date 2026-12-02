// file: examples/1.6/clinic-inspect.mts
let step = 0;
function log(message: string): void {
  step += 1;
  console.log(`${step} ${message}`); // a step number shows the order things ran in
}

let inFlight = 0; // counters, not timings: how many calls overlap, and how many ran
let peak = 0;
let calls = 0;

async function save(ref: string): Promise<string> {
  calls += 1;
  inFlight += 1;
  peak = Math.max(peak, inFlight);
  log(`start ${ref}`);
  await new Promise<void>((resolve) => setTimeout(resolve, 10));
  inFlight -= 1;
  log(`end ${ref}`);
  if (ref === "A-1002") throw new Error(`store down at ${ref}`);
  return ref;
}

async function main(): Promise<void> {
  const first = save("A-1001");
  console.log(first); // the state: Promise { <pending> }
  const second = save("A-1002");
  const outcomes = await Promise.allSettled([first, second]);
  // print status and String(reason), never the Error object (its stack has paths)
  for (const outcome of outcomes) {
    if (outcome.status === "fulfilled") log(`fulfilled ${outcome.value}`);
    else log(`rejected ${String(outcome.reason)}`);
  }
  console.log(`calls ${calls}, peak in flight ${peak}`);
}

main();
