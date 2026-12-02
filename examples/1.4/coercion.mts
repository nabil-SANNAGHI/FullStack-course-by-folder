// file: examples/1.4/coercion.mts
// unknown[] lets any value in; Number, String and Boolean convert explicitly
// "0x1A" is read as hexadecimal; "1_000" fails: separators work only in source code
const forNumber: unknown[] = ["", " 12 ", "12px", null, undefined, true, "0x1A", "1_000"];
console.log(forNumber.map((value) => Number(value)).join(" "));
console.log(parseInt("12px", 10), parseFloat("19.99 USD")); // read a prefix

const forString: unknown[] = [null, [1, 2], {}, [], -0];
console.log(JSON.stringify(forString.map((value) => String(value))));

const forBoolean: unknown[] = ["", "0", 0, Number.NaN, [], {}, 0n, "false"];
console.log(forBoolean.map((value) => Boolean(value)).join(" "));

// ordinary objects: valueOf first for a number hint, toString first for a string hint
const price = {
  valueOf(): number {
    console.log("  valueOf ran");
    return 1999;
  },
  toString(): string {
    console.log("  toString ran");
    return "USD 19.99";
  },
};
console.log(Number(price), String(price));

// a Symbol.toPrimitive method receives the hint and wins over both
const probe = {
  // [Symbol.toPrimitive]: the symbol itself is the method's key (Section 1.4.2);
  // the parameter type allows exactly these three strings
  [Symbol.toPrimitive](hint: "number" | "string" | "default"): number {
    console.log(`  hint: ${hint}`);
    return 5;
  },
};
const loose = (a: unknown, b: unknown): boolean => a == b; // == on any two values
console.log(Number(probe), `${probe}`, loose(probe, 5));
