// A record of independent fields allows states that make no sense; a union does not.
type LoadRecord = { loading: boolean; error?: string; data?: string[] };

const nonsense: LoadRecord = { loading: true, error: "timeout", data: ["pen"] };
console.log(nonsense); // loading, failed and done at once

type Load =
  | { status: "loading" }
  | { status: "failed"; error: string }
  | { status: "done"; data: string[] };

const states: Load[] = [
  { status: "loading" },
  { status: "failed", error: "timeout" },
  { status: "done", data: ["pen"] },
];
console.log(states.map((s) => s.status).join(" "));
