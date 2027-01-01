// file: examples/5.3/broken/param-property.mts
class Billing {
  constructor(readonly rate: number) {}
}

console.log(new Billing(2).rate);
