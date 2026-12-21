// file: acme-orders/server/src/stream/frame-stream.mts
// The 4.3 frame decoder as a stream stage (Chapter 4.4): bytes of any size in, orders
// out; and the reverse. The stage adds no parsing of its own.
import { Transform } from "node:stream";
import { FrameError, createFrameDecoder, encodeOrder } from "../codec/order-frame.mts";
import type { FrameOrder } from "../codec/order-frame.mts";

const asError = (cause: unknown): Error =>
  cause instanceof Error ? cause : new Error(String(cause));

// Pieces in, orders out. A bad frame fails the stream; the decoder stays failed.
export function frameDecoder(): Transform {
  const decoder = createFrameDecoder();
  return new Transform({
    readableObjectMode: true,
    transform(chunk: Buffer, _encoding, callback) {
      try {
        for (const order of decoder.push(chunk)) this.push(order);
        callback();
      } catch (cause) {
        callback(asError(cause));
      }
    },
    flush(callback) {
      const pending = decoder.pendingBytes();
      if (pending > 0) {
        callback(new FrameError(`input ended inside a frame (${pending} bytes)`));
      } else {
        callback();
      }
    },
  });
}

// Orders in, one frame per order out.
export function frameEncoder(): Transform {
  return new Transform({
    writableObjectMode: true,
    transform(order: FrameOrder, _encoding, callback) {
      try {
        callback(null, encodeOrder(order));
      } catch (cause) {
        callback(asError(cause));
      }
    },
  });
}
