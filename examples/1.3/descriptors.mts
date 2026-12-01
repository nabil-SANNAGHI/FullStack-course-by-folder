// file: examples/1.3/descriptors.mts
const line = {
  sku: "MUG",
  quantity: 2,
  unitPriceMinor: 1500, // integer cents (Section 1.2.2; Chapter 1.4)
  get totalMinor() {
    // a getter: runs on every read of line.totalMinor; this is line (Section 1.2.3)
    return this.quantity * this.unitPriceMinor;
  },
};

// returns the attributes of one own property (or undefined if there is none)
console.log(Object.getOwnPropertyDescriptor(line, "sku"));
console.log(Object.getOwnPropertyDescriptor(line, "totalMinor"));
console.log(line); // Node prints an accessor as [Getter] without calling it
console.log("total:", line.totalMinor);
line.quantity = 3;
console.log("total:", line.totalMinor); // computed again on this read
