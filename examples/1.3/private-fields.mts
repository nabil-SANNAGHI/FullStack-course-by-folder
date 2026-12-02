// file: examples/1.3/private-fields.mts
class Counter {
  #count = 0; // a private field: the # is part of the name

  get count(): number {
    return this.#count; // only code inside the class body can use #count
  }

  increment(): void {
    this.#count += 1;
  }

  static isCounter(value: object): boolean {
    return #count in value; // brand check: true only for objects this class made
  }
}

const clicks = new Counter();
clicks.increment();
clicks.increment();
console.log(clicks, clicks.count);
console.log(Object.keys(clicks), JSON.stringify(clicks));
console.log(Counter.isCounter(clicks), Counter.isCounter({ count: 2 }));
