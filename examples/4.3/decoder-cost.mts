// file: examples/4.3/decoder-cost.mts
import {
  MAX_BODY_BYTES,
  createFrameDecoder,
} from "../../acme-orders/server/src/codec/order-frame.mts";

// A header that declares the largest allowed body, then the body one byte per push.
const header = Buffer.alloc(4);
header.writeUInt32BE(MAX_BODY_BYTES);

const timeIt = (label: string, bytes: number, push: (c: Uint8Array) => void): void => {
  push(header);
  const one = Uint8Array.of(7);
  const start = performance.now();
  for (let i = 0; i < bytes; i++) push(one);
  const ms = performance.now() - start;
  console.log(label.padEnd(22), String(bytes).padStart(7), "one-byte pushes:",
    ms.toFixed(1), "ms");
};

for (const bytes of [20_000, 40_000, 1_000_000]) {
  const decoder = createFrameDecoder();
  timeIt("collect, join once", bytes, (c) => decoder.push(c));
  console.log("  pendingBytes:", decoder.pendingBytes());
}

// The pattern the decoder replaced: join everything held on every push.
for (const bytes of [20_000, 40_000]) {
  let pending: Buffer = Buffer.alloc(0);
  timeIt("concat on every push", bytes, (c) => {
    pending = Buffer.concat([pending, c]);
  });
  console.log("  pending:", pending.length);
}
