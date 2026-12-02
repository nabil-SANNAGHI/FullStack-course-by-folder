// file: examples/1.3/broken/this-before-super.mts
class ShippingRule {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }
}

class FlatShipping extends ShippingRule {
  readonly feeMinor: number;

  constructor(feeMinor: number) {
    this.feeMinor = feeMinor; // bug: this is used before super(...) ran
    super("flat");
  }
}

try {
  const rule = new FlatShipping(499);
  console.log(rule.feeMinor);
} catch (error) {
  console.log(String(error));
}
