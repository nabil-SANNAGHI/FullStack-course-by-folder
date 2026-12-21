// file: examples/4.3/stale.mts
const COUNT = 200;
const SIZE = 64;

const nonZero = (make: (n: number) => Buffer): number => {
  let total = 0;
  for (let i = 0; i < COUNT; i++) {
    for (const byte of make(SIZE)) if (byte !== 0) total++;
  }
  return total;
};

// Fill some memory with non-zero bytes and let it be reused.
for (let i = 0; i < 500; i++) Buffer.from("stale".repeat(10)).fill(0xab);

console.log(`non-zero bytes in ${COUNT} x allocUnsafe(${SIZE}):`,
  nonZero(Buffer.allocUnsafe));
console.log(`non-zero bytes in ${COUNT} x alloc(${SIZE}):`,
  nonZero(Buffer.alloc));
