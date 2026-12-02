// file: examples/1.2/clinic-bound-twice.mts
// Totals are formatted per market. The formatter reads its prefix from `this`.
interface Format {
  readonly prefix: string;
}

function formatTotal(this: Format, totalMinor: number): string {
  return `${this.prefix}${totalMinor}`;
}

const euro: Format = { prefix: "EUR " };
const format = formatTotal.bind({ prefix: "USD " }); // a default, bound early

// map's second argument and call's first both try to supply this
console.log("map thisArg:", [500, 6000].map(format, euro));
console.log("call:", format.call(euro, 500));

// fix: the format is an ordinary argument, so each caller chooses it
const formatIn = (market: Format, totalMinor: number): string =>
  `${market.prefix}${totalMinor}`;
console.log("fixed:", [500, 6000].map((total) => formatIn(euro, total)));
