// file: examples/1.3/clinic-inspect.mts
import { types } from "node:util"; // Node's helpers that check what a value is

class Line {
  sku = "MUG";

  get label(): string {
    return `line ${this.sku}`;
  }
}

const line = new Line();

// 1. where does `label` come from? walk the prototype chain, level by level
let level: object | null = line;
while (level !== null) {
  // constructor.name: the name of the class that made this level
  console.log(level.constructor.name, Object.hasOwn(level, "label"));
  level = Object.getPrototypeOf(level);
}

// 2. what kind of property is it?
console.log(Object.getOwnPropertyDescriptor(Line.prototype, "label"));

// 3. which levels are frozen?
const defaults = Object.freeze({ shipping: { feeMinor: 495 } });
console.log(Object.isFrozen(defaults), Object.isFrozen(defaults.shipping));

// 4. is `this` a proxy?
console.log(types.isProxy(new Proxy(line, {})), types.isProxy(line));
