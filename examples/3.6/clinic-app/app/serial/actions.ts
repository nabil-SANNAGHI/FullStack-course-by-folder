// file: examples/3.6/clinic-app/app/serial/actions.ts
"use server";

class Money {
  cents: number;
  constructor(cents: number) {
    this.cents = cents;
  }
}

export async function okValue(): Promise<{ at: Date; tags: Set<string> }> {
  return { at: new Date(0), tags: new Set(["a"]) };
}

export async function badFunction(): Promise<{ run: () => number }> {
  return { run: () => 1 };
}

export async function badClass(): Promise<Money> {
  return new Money(500);
}
