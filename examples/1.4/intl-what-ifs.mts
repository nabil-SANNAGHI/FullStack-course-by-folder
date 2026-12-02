// file: examples/1.4/intl-what-ifs.mts
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdEven = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  roundingMode: "halfEven", // the default is "halfExpand": half away from zero
});
// A string is read as exact decimal text, not converted to a double first
console.log(usd.format("0.125"), usdEven.format("0.125"), usdEven.format("0.135"));

const abc = new Intl.NumberFormat("en-US", { style: "currency", currency: "ABC" });
// "~" shows the no-break space; supportedValuesOf lists the codes Intl knows
const known = Intl.supportedValuesOf("currency");
const shown = abc.format(1).replaceAll("\u00a0", "~");
console.log(shown, known.length, known.includes("ABC"));

const top = Number.MAX_SAFE_INTEGER; // 2 ** 53 - 1 cents
console.log(usd.format(top / 100)); // the double nearest to the quotient
// 9007199254740991e-2 is 9007199254740991 times 10 to the -2nd
console.log(usd.format("9007199254740991e-2")); // the exact decimal value
