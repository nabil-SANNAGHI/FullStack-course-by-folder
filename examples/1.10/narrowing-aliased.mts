// A condition stored in a const still narrows the names it tested.
function size(value: string | string[]): number {
  const isText = typeof value === "string"; // the check, saved under a name
  if (isText) return value.length; // value is a string here
  return value.length; // and a string[] here
}
console.log(size("pen"), size(["a", "b"]));

function lengthOf(input: string | undefined): () => number {
  let name = input; // a let that is never assigned again keeps its narrowing
  if (name === undefined) return () => 0;
  return () => name.length;
}
console.log(lengthOf("pen")());
