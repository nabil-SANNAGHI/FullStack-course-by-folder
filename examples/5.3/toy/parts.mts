// file: examples/5.3/toy/parts.mts
// Five Acme Orders parts. Each records its construction in `built`. Prices are in cents.
export const built: string[] = [];

export class Clock {
  constructor() {
    built.push("Clock");
  }
  now(): number {
    return Date.now();
  }
}

export class Prices {
  constructor() {
    built.push("Prices");
  }
  cents(qty: number): number {
    return qty * 250;
  }
}

export class Ledger {
  static readonly inject = [Clock] as const;
  private readonly clock: Clock;
  constructor(clock: Clock) {
    built.push("Ledger");
    this.clock = clock;
  }
  entry(text: string): string {
    return `${this.clock.now()} ${text}`;
  }
}

export class Billing {
  static readonly inject = [Prices, Ledger] as const;
  readonly ledger: Ledger;
  private readonly prices: Prices;
  constructor(prices: Prices, ledger: Ledger) {
    built.push("Billing");
    this.prices = prices;
    this.ledger = ledger;
  }
  charge(qty: number): string {
    return this.ledger.entry(`charged ${this.prices.cents(qty)}`);
  }
}

export class Orders {
  static readonly inject = [Billing, Ledger] as const;
  readonly ledger: Ledger;
  private readonly billing: Billing;
  constructor(billing: Billing, ledger: Ledger) {
    built.push("Orders");
    this.billing = billing;
    this.ledger = ledger;
  }
  place(qty: number): string {
    return this.billing.charge(qty);
  }
}
