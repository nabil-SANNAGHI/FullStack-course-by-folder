// file: examples/5.5/record.mts
// A recording helper: every element calls trace(name); flush prints the names in the
// order the calls happened, one per line, then starts a new recording.
const calls: string[] = [];

export function trace(name: string): void {
  calls.push(name);
}

export function flush(title: string): void {
  console.log(title);
  for (const name of calls) console.log(`  ${name}`);
  calls.length = 0;
}
