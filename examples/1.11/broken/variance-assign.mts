// file: examples/1.11/broken/variance-assign.mts
type Animal = { name: string };
type Dog = Animal & { bark(): string };
interface Sink<in T> {
  put(value: T): void;
}

export function widen(dogSink: Sink<Dog>): Sink<Animal> {
  return dogSink;
}
