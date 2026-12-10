// file: examples/1.12/erasable-fixed.mts
// Section 1.12.4: the erasable forms of an enum and of a parameter property.
const Status = { Open: 0, Shipped: 1 } as const;
type Status = (typeof Status)[keyof typeof Status];

class Order {
  readonly id: string;

  constructor(id: string) {
    this.id = id;
  }
}

const state: Status = Status.Shipped;
console.log(state, new Order("A-1").id);
