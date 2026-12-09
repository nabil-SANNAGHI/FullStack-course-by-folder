function lengthReader(input: string | undefined): () => number {
  let name = input; // a let that is assigned again below
  if (name === undefined) return () => 0;
  const read = () => name.length; // runs later, when name may be undefined again
  name = undefined;
  return read;
}
console.log(lengthReader("a")());
