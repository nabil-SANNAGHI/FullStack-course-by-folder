// file: examples/5.3/cycle-cjs/cycle.cts
function marked(target: object): void {
  Reflect.defineMetadata("marked", true, target);
}

@marked
class Orders {
  readonly invoices: Invoices;

  constructor(invoices: Invoices) {
    this.invoices = invoices;
  }
}

@marked
class Invoices {
  readonly orders: Orders;

  constructor(orders: Orders) {
    this.orders = orders;
  }
}

console.log(Orders.name, Invoices.name);
