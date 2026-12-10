// A query value is one string, a repeated string, or missing.
type Query = string | string[] | undefined;

function firstValue(value: Query): string {
  if (value === undefined) return ""; // missing
  if (Array.isArray(value)) return value[0] ?? ""; // repeated: take the first
  return value; // only a string is left
}

const inputs: Query[] = [undefined, ["a", "b"], "c"];
console.log(JSON.stringify(inputs.map(firstValue)));
