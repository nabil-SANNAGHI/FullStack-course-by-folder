// file: examples/1.3/broken/hash-outside.mts
class Hidden {
  #n = 1;

  read(): number {
    return this.#n;
  }
}

const h = new Hidden();
console.log(h.#n); // outside the class body
