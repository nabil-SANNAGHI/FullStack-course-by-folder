// file: examples/1.12/quiz/q1-guard.mts
type Money = { currency: string; cents: number };

function isMoney(value: unknown): value is Money {
  return typeof value === "object" && value !== null && "cents" in value;
}

const input: unknown = JSON.parse('{"cents":"250"}');
if (isMoney(input)) {
  console.log(input.cents + 1, typeof input.cents);
  console.log(input.currency);
}
