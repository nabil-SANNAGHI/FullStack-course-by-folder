// file: examples/1.3/shipping-rules.mts
class ShippingRule {
  static readonly MAX_FEE_MINOR = 5000; // a class constant, inherited by subclasses
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  quote(subtotalMinor: number): number {
    return 0; // the base rule charges nothing; subclasses override quote
  }

  describe(): string {
    return `rule ${this.name}`;
  }
}

class FlatShipping extends ShippingRule {
  readonly feeMinor: number;

  constructor(feeMinor: number) {
    super("flat"); // runs ShippingRule's constructor; this is usable after it
    if (feeMinor > ShippingRule.MAX_FEE_MINOR) {
      throw new RangeError(`fee too high: ${feeMinor}`);
    }
    this.feeMinor = feeMinor;
  }

  static flat(feeMinor: number): FlatShipping {
    return new FlatShipping(feeMinor); // a named factory method
  }

  quote(subtotalMinor: number): number {
    return this.feeMinor;
  }

  describe(): string {
    return `${super.describe()}: ${this.feeMinor}`; // the parent's version, extended
  }
}

class FreeOver extends ShippingRule {
  readonly feeMinor: number;
  readonly thresholdMinor: number;

  constructor(feeMinor: number, thresholdMinor: number) {
    super("free-over");
    this.feeMinor = feeMinor;
    this.thresholdMinor = thresholdMinor;
  }

  quote(subtotalMinor: number): number {
    return subtotalMinor >= this.thresholdMinor ? 0 : this.feeMinor;
  }

  describe(): string {
    return `${super.describe()}: ${this.feeMinor} under ${this.thresholdMinor}`;
  }
}

const rules: ShippingRule[] = [
  new ShippingRule("pickup"),
  FlatShipping.flat(499),
  new FreeOver(499, 5000),
];
for (const rule of rules) {
  // one call, different behavior per class (polymorphism)
  console.log(rule.describe(), "->", rule.quote(3000), rule.quote(6000));
}
console.log(Object.getPrototypeOf(FreeOver) === ShippingRule, FreeOver.MAX_FEE_MINOR);
