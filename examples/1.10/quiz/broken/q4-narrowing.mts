// file: examples/1.10/quiz/broken/q4-narrowing.mts
function describe(value: string | number | null): string {
  if (value === null) return "null";
  const size = value.length;
  if (typeof value === "string") return `text of ${size}`;
  return `number ${value} has length ${size}`;
}

for (const input of ["ab", 7, null, ""]) {
  console.log(describe(input));
}
