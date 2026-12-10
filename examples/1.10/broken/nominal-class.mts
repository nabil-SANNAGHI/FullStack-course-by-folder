// file: examples/1.10/broken/nominal-class.mts
class Box {
  #secret = 1; // a #private field makes the class compare by declaration
  get(): number {
    return this.#secret;
  }
}
const twin: Box = { get: () => 1 };
console.log(twin.get());
