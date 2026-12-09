// file: examples/1.11/broken/union-too-big.mts
type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
// Five digits: 10 to the power 5 = 100,000 members, over the compiler's limit.
export type Code = `${Digit}${Digit}${Digit}${Digit}${Digit}`;
