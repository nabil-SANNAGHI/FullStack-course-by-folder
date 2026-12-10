// file: examples/1.11/quiz/broken/q8-variance.mts
type Animal = { name: string };
type Dog = Animal & { bark(): string };

interface Reader<out T> {
  get(): T;
}
interface Writer<in T> {
  put: (value: T) => void;
}

export function assign(
  dogReader: Reader<Dog>,
  animalReader: Reader<Animal>,
  dogWriter: Writer<Dog>,
  animalWriter: Writer<Animal>,
): unknown[] {
  const a: Reader<Animal> = dogReader;
  const b: Writer<Animal> = dogWriter;
  const c: Reader<Dog> = animalReader;
  const d: Writer<Dog> = animalWriter;
  return [a, b, c, d];
}
