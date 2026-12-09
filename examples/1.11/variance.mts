// file: examples/1.11/variance.mts
type Animal = { name: string };
type Dog = Animal & { bark(): string };

// out T: values only come out. in T: values only go in. in out T: both.
interface Source<out T> {
  get(): T;
}
interface Sink<in T> {
  put(value: T): void;
}
interface Cell<in out T> {
  get(): T;
  set(value: T): void;
}
// Property syntax: a function-typed property is checked strictly.
interface PropSink<T> {
  put: (value: T) => void;
}
// Method syntax: the same shape, checked loosely (bivariant).
interface MethodSink<T> {
  put(value: T): void;
}

const dog: Dog = { name: "Rex", bark: () => "woof" };
const dogs: Dog[] = [dog];
// An array of Dog is accepted as an array of Animal: covariance.
const animals: Animal[] = dogs;
animals.push({ name: "Tom" });
// Tom now sits in a list typed as Dog[]: the compiler did not stop it.
console.log(dogs.length, dogs[1]?.bark === undefined);

const dogSource: Source<Dog> = { get: () => dog };
const animalSource: Source<Animal> = dogSource;
const animalSink: Sink<Animal> = { put: (a) => console.log("saw", a.name) };
const dogSink: Sink<Dog> = animalSink;
dogSink.put(dog);

// Method syntax lets a Dog handler stand in for an Animal handler.
const methodSink: MethodSink<Dog> = { put: (d) => console.log(d.bark()) };
const looseSink: MethodSink<Animal> = methodSink;
// Property syntax refuses the same step.
const propSink: PropSink<Dog> = { put: (d) => console.log(d.bark()) };
// @ts-expect-error a PropSink<Dog> may not stand in for a PropSink<Animal>
const strictSink: PropSink<Animal> = propSink;

const cell: Cell<Dog> = { get: () => dog, set: () => {} };
export { animalSource, looseSink, strictSink, cell };
