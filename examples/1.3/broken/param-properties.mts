// file: examples/1.3/broken/param-properties.mts
class Stock {
  constructor(private readonly sku: string) {} // a parameter property

  label(): string {
    return this.sku;
  }
}

console.log(new Stock("MUG").label());
