// file: examples/1.12/broken/param-prop.mts
// Section 1.12.4: a parameter property needs a generated assignment.
class Order {
  constructor(public id: string) {}
}

console.log(new Order("A-1").id);
