function lengthReader(input: string | undefined): () => number {
  let name = input; // a let that is assigned again below
  if (name === undefined) return () => 0;
  const read = () => name.length; // TS18048: name may be undefined again when this runs
  name = undefined;
  return read;
}
console.log(lengthReader("a")());
