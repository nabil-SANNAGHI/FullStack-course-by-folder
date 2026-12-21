// file: examples/4.4/broken/pipeline-array.mts
// Does not type-check on purpose: the array form with an options object.
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";

const streams = [Readable.from(["a"]), createGzip(), new Writable()];
await pipeline(streams, { signal: new AbortController().signal });
