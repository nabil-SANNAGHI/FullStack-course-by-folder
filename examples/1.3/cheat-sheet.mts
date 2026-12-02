// file: examples/1.3/cheat-sheet.mts
// Chapter 1.3 on one page. Run: node examples/1.3/cheat-sheet.mts
// Helpers are copied from earlier files, not imported.

// 1. Descriptors: a literal's properties default to writable, enumerable and
//    configurable true; Object.defineProperty defaults all three to false.
//    A getter runs on every read and computes the value then.
const line = {
  quantity: 2,
  unitPriceMinor: 1500, // integer cents (Section 1.2.2; Chapter 1.4)
  get totalMinor() {
    return this.quantity * this.unitPriceMinor;
  },
};
Object.defineProperty(line, "secret", { value: 42 });
const secret = Object.getOwnPropertyDescriptor(line, "secret");
console.log("defaults:", secret?.writable, Object.keys(line));
line.quantity = 3;
console.log("getter:", line.totalMinor);

// 2. Lookup walks the prototype chain; a write creates an own property.
//    Use Object.create(null) for a dictionary: it inherits nothing.
const defaults = { label: "standard" };
const express: { label: string } = Object.create(defaults); // type is any (Chapter 1.10)
console.log("lookup:", express.label, Object.hasOwn(express, "label"));
express.label = "express";
console.log("write is own:", defaults.label, Object.keys(express));
const dictionary: Record<string, unknown> = Object.create(null);
console.log("no prototype:", "toString" in dictionary, "toString" in {});

// 3. A class is a constructor plus methods on its prototype. A subclass calls
//    super() before it touches this. Static members live on the class itself.
class Item {
  static created = 0; // one value, shared, read as Item.created
  sku: string;
  constructor(sku: string) {
    this.sku = sku;
    Item.created += 1;
  }
  describe(): string {
    return `item ${this.sku}`;
  }
}
class GiftItem extends Item {
  note: string;
  constructor(sku: string, note: string) {
    super(sku); // must run before this.note
    this.note = note;
  }
  describe(): string {
    return `${super.describe()} (${this.note})`;
  }
}
const gift = new GiftItem("MUG", "wrap it");
console.log("class:", gift.describe(), Object.hasOwn(gift, "describe"), Item.created);

// 4. #x is enforced by the engine at run time; TS private only by tsc, and the
//    field is still an ordinary property at run time.
class Stock {
  #onHand = 5; // invisible to Object.keys, JSON and code outside the class
  private reserved = 1; // tsc blocks stock.reserved outside; JavaScript does not
  available(): number {
    return this.#onHand - this.reserved;
  }
}
const stock = new Stock();
console.log("private:", Object.keys(stock), JSON.stringify(stock), stock.available());

// 5. freeze is shallow: nested objects stay writable. Spread is a shallow copy;
//    structuredClone is deep but returns plain objects, not class instances.
const settings = Object.freeze({ shipping: { feeMinor: 499 } });
settings.shipping.feeMinor = 0; // allowed: only the outer object is frozen
console.log("freeze:", Object.isFrozen(settings), settings.shipping.feeMinor);
const spread = { ...settings };
const deep = structuredClone(settings);
const shared = spread.shipping === settings.shipping; // same nested object
console.log("copies:", shared, deep.shipping === settings.shipping);
const cloned = structuredClone(gift);
console.log("clone:", cloned instanceof GiftItem, cloned);

// 6. A proxy intercepts operations with traps; Reflect does the default.
//    Private fields do not pass through a proxy: proxy a plain snapshot instead.
const logged = new Proxy(line, {
  get(target, key, receiver) {
    console.log("trap get", String(key));
    return Reflect.get(target, key, receiver); // forward, with the receiver
  },
});
console.log("proxy:", logged.quantity);
const viewOfStock = new Proxy(stock, {});
try {
  viewOfStock.available();
} catch (error) {
  console.log("through proxy:", String(error));
}
