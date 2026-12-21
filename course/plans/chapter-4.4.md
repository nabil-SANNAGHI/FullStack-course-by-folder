# Chapter 4.4 — Streams & Backpressure

Status: approved (automatic, 2026-12-21)

Part: 04. Prerequisites: 4.1 (the loop, the `server/` package 4.1.10: "a stream of chunks"
was named there), 4.2 (the worker pool and its unbounded queue 4.2.9 to 4.2.11: this chapter
feeds it through a stream; `runFrame` 4.3.10), 4.3 (`Buffer`, chunks that split a character
4.3.4, the length-prefixed frame 4.3.7, `createFrameDecoder` 4.3.9: the chapter wraps it as
a stream stage; the 4.3.7 forward pointer "NDJSON is Chapter 4.4" is kept here), 1.5.5
(generators), 1.6.6 (async generators, async iterables, `for await...of`: the owner of
what a stream's `Symbol.asyncIterator` plugs into), 1.7.5 (`AbortSignal`, cancellation),
1.7.2 and 1.7.3 (errors, `finally`), 1.6.4 (promises, an unhandled rejection), 3.7.6 (Web
Streams: `ReadableStream`, `pull`, the general idea of backpressure, NDJSON), 1.1.7
(`node:test`). Forward only (one plain sentence each, no teaching; "Chapter", not
"Section"): Chapter 4.5 (`fs`: `createReadStream` is named once; `process.stdout`), 4.6
(`EventEmitter`: every stream is one; `events.once` is used as "an awaited event"), 4.7
(`node:http`: `IncomingMessage` is a `Readable`; the export route), 4.8 (logging a stream
error), 4.9 (`child_process` stdio streams), 4.10 (reading memory numbers), 4.11 (a stream
open at shutdown), Part 07 (Chapter 7.2 pagination; the real export route), Part 08
(Chapter 8.2: a decompression bomb is named, not studied).

## Scope

How Node.js moves data that is too big, too slow or too late to hold at once. One idea
carries the chapter: **a producer must not outrun its consumer**, and Node's stream classes
are the machinery that stops it. Four layers, each added when the previous one cannot
answer the next question: the **four stream kinds** and the **chunk** (`Readable`,
`Writable`, `Duplex`, `Transform`; bytes against `objectMode`); how to **read** one
(**flowing** and **paused** modes, `'data'`, `'readable'`, `for await`, `Readable.from`);
how to **write** one and what **backpressure** is (`write()` returning `false`, `'drain'`,
`highWaterMark`, a source that obeys `push()`; the measured cost of ignoring it); and how
to **connect** them (`Transform`, `pipeline`, errors and cleanup, `finished`, `destroy`,
cancellation with `AbortSignal`, async generators as stages). It then names the streams a
reader meets next (`node:zlib`, `fs`, HTTP bodies) and the bridge to Web Streams, and ends
in a streaming CSV export, a frame-decoding stage that finally takes chunks of any size
(the promise of 4.3.7), and a pricing stage that feeds the worker pool without letting its
queue grow.

Out of scope, named in one sentence at most: `fs` beyond "`createReadStream` returns a
`Readable`" (Chapter 4.5; one line run to show the class and the `ENOENT` error), HTTP
servers and bodies beyond "`IncomingMessage` is a `Readable`; `ServerResponse` is not an
`instanceof Writable` but has `write`, `end` and `'drain'`" (Chapter 4.7; one three-line
server on **port 0**, no fixed port), `process.stdin`/`stdout` (4.5), `EventEmitter`
(4.6), the experimental `Readable` operators `map`, `filter`, `forEach`, `toArray`, `take`,
`drop`, `flatMap`, `reduce` (the docs mark them **Stability: 1 - Experimental**; `map` with
`concurrency` is run once, **flagged**, in 4.4.8 as the shortcut for what the lab writes by
hand), `stream.compose` and `Duplex.from` (stable since v24.0.0 and v22.17.0 per the docs
history; one run each, named in 4.4.8), `stream.setDefaultHighWaterMark` (docs name it;
**not run**), `Readable.prototype.wrap` and the legacy "classic" stream (named only; **not
run**), `cork`/`uncork` (named, not run), `_construct`, `_final` (named), `Stream` from
`node:stream` as the old base class, the `node:stream/consumers` helpers (exist in the docs
index; **not fetched, not run**), `node:readline` (4.5), `TransformStream` and
`WritableStream` internals (3.7.6; `Readable.toWeb`/`fromWeb`/`Writable.toWeb` are run once
each in 4.4.9), sockets (4.7), compression levels and `brotli` (`createGzip` is run;
`createBrotliCompress` exists, **not run**), decompression bombs (Chapter 8.2: one
sentence), Windows (the docs say the byte default is 16 KiB there: quoted, **not run**),
Node.js versions other than 26.14.0 (the docs page read is v26.15.1; behaviour on 26.15.1
**not run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`. The memory
probes read `process.memoryUsage()` (`arrayBuffers`, `external`), so they run as `env -u
NODE_OPTIONS node ...` (the 4.2 and 4.3 convention; the saved output's first line prints
`NODE_OPTIONS ""`). Every probe below ran under `timeout`. The probes need no port except
one three-line HTTP server on port **0** (the system chooses one); ports **3631 to 3634**
are reserved and unused (4.1 used 3601 to 3610, 4.2 reserved 3611 to 3614, 4.3 reserved
3621 to 3624). No test and no example writes a file or needs the network.

## Verified facts already in hand

Every item was run on 2026-12-21 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use
26`; `node -v` printed `v26.14.0`), Linux x86_64, 4 CPUs, in scratch folders outside the
repo (`.../scratchpad/p44` for the probes `kinds.mts`, `bp.mts`, `mem.mts`, `bp2.mts`,
`pipe.mts`, `tx.mts`, `misc.mts`, `life.mts`; `.../scratchpad/ao44` for a copy of
`acme-orders` made as in 4.3: `tar` without `node_modules`, `cp -al` of the three
`node_modules` folders (root of `acme-orders`, `web-next` and `web`; **without the
`web-next` one `npm test` fails 5 tests with "Cannot find package 'next'": a scratch-copy
artefact, not a repo problem**)). Each probe ran at least twice and `cmp` found the two
outputs **identical** except where a number is said to vary (memory probes: `rss` and
sampled peaks). None of this is book text: every section writer re-runs the item into a
saved file and replaces any number that differs. Plan numbers are leads, not results.

1. **The four kinds** (4.4.2; `kinds.mts`, identical). `new Readable({ read() {} })`,
   `Writable`, `Duplex` and `Transform` all `instanceof EventEmitter` `true`;
   `readable`/`writable` flags `true false`, `false true`, `true true`, `true true`.
   `Transform instanceof Duplex` `true`; `Duplex instanceof Readable` `true` and
   `instanceof Writable` `true`; `PassThrough instanceof Transform` `true`. `stream.
   getDefaultHighWaterMark(false)` **65536** and `(true)` **16** (docs read: "defaults to
   16 for objectMode; for byte streams 65536 (64 KiB) on non-Windows platforms and 16384
   (16 KiB) on Windows"; history "v22.0.0 bump default highWaterMark"; the function was
   added v19.9.0 and v18.17.0). A `Readable` and `Writable`: 65536 each; `objectMode`
   16; a `Transform` has **two** marks (`readableHighWaterMark` and
   `writableHighWaterMark`: 65536 / 65536, and 16 / 16 in `objectMode`); a custom
   `highWaterMark: 3` reads back 3. The docs (read, section "Buffering"): it is "a
   threshold, not a limit" and counts bytes, objects (`objectMode`) or UTF-16 code units
   (string streams).
2. **Modes and events** (4.4.3; `kinds.mts`). `readableFlowing` of a fresh `Readable.from`:
   `null`; after `on("data")` `true`; after `pause()` `false`; after `resume()` `true`.
   Events in order for `["a","b","c"]`: `data a`, `data b`, `data c`, `end`,
   `readableEnded true`, then `close` (`destroyed true`: **a stream that ends
   destroys itself**: `autoDestroy`, the docs section not read: say "observed"). The
   `'readable'` event with `read()`: `push("hello")`, `push(" world")`, `push(null)` gave
   `read()` `"hello"` with `readableLength` 6, then `" world"`, then `null`:
   **one buffered chunk per call**. The docs History (read) says: "v26.0.0: when called
   without a `size` argument, `readable.read()` now returns one buffered chunk per call
   instead of draining the entire internal buffer" (`::: version`: older text on the web
   says `read()` returns everything buffered). After the end `readableFlowing` is
   `false`. `for await (const c of Readable.from(["x","y"]))` gave `x`, `y` and the
   stream was `destroyed` after the loop; **`break` out of the loop destroyed it too**
   (`life.mts`). `Readable.from("hello")` gave **one** chunk, the string (not five
   characters); `Readable.from(Buffer.from("hello"))` one `Buffer`; `Readable.from`
   sets `objectMode` `true` and `readableHighWaterMark` **1** (docs read: "By default,
   `Readable.from()` will set `options.objectMode` to `true`, unless this is explicitly
   opted out by setting it to `false`"; the mark 1 is **observed**, not in the docs
   read); `{ objectMode: false }` turns it off. `resume()` with **no** `'data'`
   listener let the stream reach `'end'`: **the chunks were discarded** (`life.mts`).
   `setEncoding("utf8")` over the euro sign split 1 + 2 bytes gave `["€"]`; the same
   split with `chunk.toString()` per chunk gave `["\ufffd","\ufffd\ufffd"]` (the 4.3.4
   defect again: the stream's own decoder is a `StringDecoder`, an inference from the
   result, **not read** in the docs).
3. **`write()`, `false` and `'drain'`** (4.4.4; `bp.mts`, identical). A `Writable` with
   `highWaterMark` 65536 whose `write` finishes on the next loop turn (`setImmediate`),
   fed 12 chunks of 16,384 bytes: `writableLength` after each write **16384, 32768, 49152,
   65536** and the **fourth** `write()` returned `false` (`writableNeedDrain` `true`);
   after `await once(sink, "drain")` `writableLength` was 0; the same at writes 8 and 12:
   `falses 3 drains 3`; `end()` then `'finish'` (`writableFinished` `true`). Docs (read,
   `writable.write`): "the return value is `true` if the internal buffer is less than
   the `highWaterMark` ... after admitting `chunk`. If `false` is returned, further
   attempts to write data to the stream should stop until the `'drain'` event is
   emitted" (so the write that reaches the mark returns `false`, as run). Writing after
   `end()`: an `'error'` event, `ERR_STREAM_WRITE_AFTER_END` "write after end".
   `write(null)` in `objectMode`: `ERR_STREAM_NULL_VALUES` (`tx.mts`). A `Writable`
   receives a string as a `Buffer` by default (`Buffer/buffer`), and as the string
   (`string/utf8`) with `decodeStrings: false` (`tx.mts`).
4. **Ignoring `false`: memory** (4.4.4; `mem.mts`, two runs each, `env -u NODE_OPTIONS`;
   MiB). 5,000 writes of a fresh `Buffer.alloc(65536)` (312.5 MiB in all) to the slow
   `Writable` of fact 3. **Ignoring the return value**: no error, no warning; after the
   loop only **1** write had reached the sink, `writableLength` **312.5 MiB**,
   `arrayBuffers` **312.6**, `external` 317.2, `rss` 383.5 (from 62.4); `write()` returned
   `false` 5,000 times; the queue then drained and `'finish'` came. **Honouring it**
   (`await once(sink, "drain")` after each `false`): `writableLength` peaked at **65536
   bytes** (printed `0.1 MiB`: print KiB), sampled `arrayBuffers` peaked at 19.4 and 19.3
   MiB (start 2.3), `rss` 88.6; all 5,000 written. The two runs differed only in `rss`
   and the sampled peaks by 0.1 MiB (say "about 19"). `bp2.mts` (3,000 chunks of 64 KiB,
   `Readable` class that **obeys `push()`**, slow `Writable`): `pipeline`, `.pipe()` and
   a manual `pause()`/`'drain'`/`resume()` all had a **maximum of 1 chunk produced
   ahead of consumption** and sampled `arrayBuffers` peaks 27 to 30, 27 to 28 and 23 to
   24 MiB; the **naive** `'data'` handler that ignores `write()`'s result had **2,998
   chunks ahead** and peaked at **188 MiB** (both runs: 187.5 MiB is 3,000 x 64 KiB). The
   first `push()` returned `false` after 1 chunk because one chunk equals the mark.
   **A `Readable` that pushes after `push()` said `false`** is not refused: objectMode
   `push` of 20 objects: first `false` at the 16th, `readableLength` 20 (`life.mts`):
   `highWaterMark` is a threshold.
5. **A `Transform` has two buffers** (4.4.6; `life.mts`). `new Transform({ highWaterMark:
   4, transform(c, e, cb) { cb(null, c) } })` with **no reader** of its output: 20
   one-byte writes: first `write()` `false` at the **7th**, `transform()` called **4**
   times, `readableLength` 4, `writableLength` 17 (the output side filled to its mark,
   then the input side). Docs (read): "`transform._transform()` is never called in
   parallel; ... to receive the next chunk, `callback` must be called"; "data written to
   the stream can cause the `Writable` side to become paused if the output on the
   `Readable` side is not consumed"; "`_flush()` runs before `'end'`".
6. **`.pipe()` against `pipeline`** (4.4.7; `pipe.mts`, `tx.mts`, identical). Source of
   three rows, a `Transform` that fails on `row2`, a `Writable`. **`.pipe()`**: the
   transform emitted `error(bad row)` and `close` and was destroyed; **the source and the
   sink emitted nothing and were not destroyed** (`destroyed src false boom true out
   false`): they stay open. With **no** `'error'` listener on the failing stage the error
   became an **`uncaughtException`** (`bad row` caught by a `process.once` handler; the
   process would exit). Docs (read, `readable.pipe`): if the `Readable` emits an error
   "the `Writable` destination is not closed automatically ... you must manually close
   each stream in order to prevent memory leaks". **`pipeline` (promise form)**:
   rejected with `bad row`; all three streams emitted `error(bad row)` and `close` and
   `destroyed` was `true` for all three. Docs (read): "`stream.pipeline()` will call
   `stream.destroy(err)` on all streams except `Readable` streams that have emitted
   `'end'` or `'close'` and `Writable` streams that have emitted `'finish'` or
   `'close'`"; it "leaves dangling event listeners ... after the callback has been
   invoked" (named, one clause). Success path events (`life.mts`): `src.end mid.end
   mid.finish out.finish mid.close out.close src.close` (**say "observed"; the order of
   `close` events is not documented in the pages read**).
7. **Lifecycle and `finished`** (4.4.7; `pipe.mts`). `stream/promises.finished` on a
   stream `destroy()`ed **without** an error **rejected** with `Premature close`
   (`ERR_STREAM_PREMATURE_CLOSE`); the callback form of `finished` got the error given to
   `destroy(err)`; a `PassThrough` `destroy()`ed with no error emitted only `close`
   (`errored null`, no `'end'`); `pipeline(Readable.from(...), sink)` where the sink
   destroys itself after its first write rejected with `ERR_STREAM_PREMATURE_CLOSE`.
   `finished` options and history (docs read): `error`, `readable`, `writable`, `signal`
   (v15.11.0); callback waits for `'close'` (v14.0.0); it "leaves dangling event
   listeners ... after callback has been invoked".
8. **Transforms** (4.4.6; `tx.mts`, identical). A line splitter `Transform` with
   `readableObjectMode: true` and a `flush` that pushes the last unterminated line, fed
   `"one\ntw"` and `"o\nthree"` as `Buffer`s, gave `['one', 'two', 'three']`;
   `writableObjectMode` `false`, `readableObjectMode` `true`, marks **65536 / 16**
   (the two sides are separate). Callback forms: `cb(null, data)` and `this.push(...)`
   then `cb()`; an upper-casing `Transform` over `["ab","cd"]` gave `AB`, `CD`. **The
   splitter above decodes each chunk with `toString()`**: it breaks a character split
   by a chunk boundary (4.3.4); the book's version uses `StringDecoder` (4.3.4) or
   `setEncoding` and a test splits the euro sign (the writer runs it; **not run in this
   plan**). An async generator as a pipeline stage dropped 2 and doubled the rest:
   `[10, 30]` for `[1,2,3]` with `n * 10`.
9. **`Readable.from` is lazy** (4.4.3; `tx.mts`). An async generator of 1,000 numbers
   behind `Readable.from`: after **one** read and 10 ms the generator had been pulled
   **2** times, `readableLength` 1 (mark 1 plus the one in flight): the source does not
   run ahead of the consumer (the 1.5.5 "lazy" idea, now with a number).
10. **`pipeline` results and generators** (4.4.7, 4.4.8; `pipe.mts`). `await pipeline(
    Readable.from([1,2]), async function*(s){... yield x*2}, async function(s){ sum })`
    resolved `6`: **a last stage that is an async function returns its value as the
    promise's result** (docs for this form **not read**: say "observed"). `pipeline`
    **array form** and the `{ signal }` options object: the TypeScript overloads reject
    `pipeline([a, b], {})` when the array is a union-typed variable (`tsc`: "Source has 1
    element(s) but target requires 2"); the lab uses two explicit calls (fact 16).
11. **Cancellation** (4.4.8; `misc.mts`, identical). `pipeline(source, sink, { signal })`
    with `ac.abort()` after 40 ms: rejected `AbortError` with `code` `ABORT_ERR`
    (chunks had flowed); a signal **already aborted**: the same `AbortError` and
    nothing was started; `addAbortSignal(signal, readable)` + abort: the stream's
    `'error'` carried `AbortError`. Docs (read): "When the signal is aborted, `destroy`
    will be called on the underlying pipeline, with an `AbortError`." `Readable#map`
    and `filter`: `[4, 6, 8]` for `[1,2,3,4].map(n*2).filter(>2)`; `map(fn, { concurrency:
    3 })` over six items where item 1 is slow: completion order `2,3,4,5,1,6`, **output
    order `1,2,3,4,5,6`** (ordered); docs (read): **Stability: 1 - Experimental** for
    `map` and `filter`. `compose(t1, t2)` returned a `Duplex`; result `["A!","B!"]`;
    `Duplex.from(async function*)` gave `["q?"]`; docs history: `compose` stable
    v24.0.0 and v22.17.0 (the page excerpt had no separate Stability line for
    `Duplex.from`: **say "named, run once"**).
12. **`node:zlib`** (4.4.9; `misc.mts`). `createGzip()` is a `Transform` (`instanceof
    Transform` `true`, marks 65536 / 65536); 6,000 bytes of `"hello ".repeat(1000)` became
    **53** bytes with magic `1f8b`; `createGunzip()` restored 6,000; **bad input**:
    `Z_DATA_ERROR` "incorrect header check" (a `pipeline` rejection; **no `code` named
    in the docs read: say "observed"**). The lab's export (fact 15) gzips the real CSV.
13. **Other sources and sinks** (4.4.9; `misc.mts`, `life.mts`). `fs.createReadStream(
    new URL(import.meta.url))`: `instanceof Readable` `true`, mark **65536**, not object
    mode, **1** chunk for a small file; a missing path rejected the loop with `ENOENT`
    (4.5 owns `fs`). A three-line `http.createServer` on port 0: `req instanceof
    Readable` **true**; **`res instanceof Writable` false**, `res instanceof Stream`
    `true`, `res.write`/`res.end` are functions; `pipeline(Readable.from(["x","y"]), res)`
    delivered body `xy`; a 200,000-byte POST body read with `'data'` totalled 200000
    (4.7 owns the rest). **Web Streams bridge**: `Readable.toWeb(Readable.from(["a","b"]))`
    is a `ReadableStream` and `for await` gave `a`, `b`; `Readable.fromWeb(new
    ReadableStream(...))` of two `Uint8Array`s gave chunks `hi` and ` there`
    (`readableObjectMode` `false`); `Writable.toWeb` returns a `WritableStream`;
    `Duplex.toWeb(duplex)` returns `{ readable, writable }` (keys `writable,readable`);
    docs history (read): `toWeb`/`fromWeb` marked stable in v24.0.0 and v22.17.0;
    `Duplex.toWeb` added v17.0.0 (options `readableType`, v25.7.0). `TransformStream`,
    `ReadableStream` and `WritableStream` are globals.
14. **Frame decoding as a stage** (4.4.11; the lab files below, scratch `ao44`). Prototype
    `server/src/stream/frame-stream.mts` (`frameDecoder()`: a `Transform` with
    `readableObjectMode`, `transform` calling the lab's `createFrameDecoder().push`, a
    failure passed to the callback, `flush` failing with `FrameError("input ended inside
    a frame (N bytes)")` when `pendingBytes() > 0`; `frameEncoder()`: `writableObjectMode`,
    `encodeOrder`). Test (4 of the 11): three orders including `ord_café` and `MUG€`
    decode to the same objects when fed as one piece, **split at every byte offset into
    two pieces (every cut from 0 to the length)**, and **one byte at a time**; 1,000
    orders round trip through `frameEncoder` and `frameDecoder`; the header `ff ff ff
    ff` rejects `FrameError` and **both the decoder and the sink are `destroyed`**; input
    one byte short rejects `/ended inside a frame/`.
15. **The streaming export** (4.4.10; prototype `server/src/export/export-orders.mts`,
    `server/bin/export-demo.mts`). `csvChunks(orders, batchSize)` is an **async generator**:
    it yields the header (`await exportOrdersCsv([])`), then for each batch
    `(await exportOrdersCsv(batch)).slice(header.length)` (the core builds one string per
    call: its limit, said once); `exportOrders(orders, sink, { batchSize, gzip, signal })`
    is `Readable.from(csvChunks(...))` piped through optional `createGzip()` to the sink
    with `pipeline`. Tests (4): **10,000 orders streamed in batches of 1, 7, 500 and
    20,000 equal `exportOrdersCsv(all)` exactly**; gzip output starts `1f8b` and
    `gunzipSync` gives the same text (2,000 orders); a **stalled writer** (`highWaterMark:
    1`, never calls its callback) from a source of 100,000 orders with batch 10: after
    the first write plus 100 loop turns (`setImmediate`), **10** orders had been pulled
    (one batch: the generator ran only far enough to fill `Readable.from`'s buffer), and
    100 more turns later still 10; aborting the signal rejected `AbortError` and
    `stalled.destroyed` was `true`; an **error thrown by the source at order 25**
    rejected with its message and the sink was `destroyed` (gzip on). The demo
    (`export-demo.mts`, 200,000 orders, `env -u NODE_OPTIONS`, 2 runs x 2): **memory**
    (all orders in an array, one string) peak `heapUsed` **133 and 129 MiB**, 1,008 and
    1,073 ms; **stream** into a counting `Writable` peak `heapUsed` **29 and 29 MiB**,
    1,124 and 1,075 ms; both 6,288,936 bytes. Reading for the book: a bounded heap at
    the same speed; the sampling is at write time and one machine's.
16. **The pricing stage** (4.4.11; prototype `server/src/stream/price-stream.mts`).
    `priceStream(pool, batchSize = 100)`: an `objectMode` `Transform` that collects orders
    (`FrameOrder`) into a batch, and when it is full calls `pool.runFrame(toFrame(
    encodeOrders(batch)))` and **does not call `done()` until the pool answered**, then
    pushes `{ id, totalMinor }` per order; `flush` prices the last partial batch.
    Tests (3 of the 11), pool size 2: **1,050 orders in batches of 100 give the same
    ids in order and the same totals as one `pool.run`** (the partial batch of 50
    exercises `flush`); **while 2,000 orders stream through, the deepest
    `pool.stats().queued` seen by the sink was <= 1** (it printed within the bound in 3
    runs; the writer prints the real maximum), against **50 `runFrame` calls in a
    loop: `stats().queued` is 48 (`jobs - size`) immediately**, deterministic because all
    50 are submitted before any worker answers; a **closed pool** rejects the stream with
    `/pool is closed/` and the stage and the sink are `destroyed`. A stage that waits for
    each batch uses **one worker at a time** (honest: the stream keeps the queue short
    but does not use the other workers; the exercise 5 window and the experimental
    `map({ concurrency })` of fact 11 are the way to more; **not measured here**).
17. **Counts** (scratch `ao44`, three runs, `npm test`): baseline **329** (also run in the
    repo: 329, 329 pass, 10.8 s) + export 4 + frame stream 4 + price stream 3 = **340**,
    340 pass, 0 fail, 11.6 to 12.2 s; `npm run typecheck` exit 0; `node --test
    server/test/` 34 (23 before). `tsc` found **one** error in the prototype (fact 10: the
    `pipeline` array overload); no other.
18. **`ServerResponse`, `Stream` and the 4.7 boundary** (fact 13): the claim "a response is
    a Writable" is **false for `instanceof`** on 26.14.0 and the docs page of 4.7 must be
    the one that explains it (**not read here**); 4.4 says only what ran.

Not verified (the book says "not run" where a section needs the claim): behaviour on
Windows (16 KiB byte default per docs) or macOS; Node.js 26.15.1 or other versions
(`read()` changed in v26.0.0, `highWaterMark` default in v22.0.0: docs history only);
`stream.setDefaultHighWaterMark`; `cork`/`uncork`; `_construct`/`_final`; classic
streams and `wrap`; `node:stream/consumers`; `createBrotliCompress`; `Readable`
operators other than `map`/`filter`; the exact `autoDestroy` and `emitClose` text of the
docs (the page was fetched in three parts of 100,000 characters by a small model: the
`'close'`/`'error'` ordering and `autoDestroy` sections were **not read**; the book says
"observed" for every event order); the docs text of `Readable.from`'s mark 1; `pipeline`
with the last stage an `async function`; speed of the stream path against the batch path
on a long run (only the demo's 200,000 orders); a Transform that pushes many outputs per
input and ignores `push()`'s result (named: bounded by one input chunk, **not run**);
`pipeline` leaving listeners (docs only); a `Duplex` (a socket) in a real pipeline (4.7).

## Sections (15)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.4.01-why-this-matters.md | 1, 2 | 220 |
| 2 | Streams, chunks and the four kinds | 4.4.02-stream-kinds.md | 3 | 440 |
| 3 | Reading: flowing and paused modes, `'data'`, `'readable'` and `for await` | 4.4.03-reading-streams.md | 3 | 480 |
| 4 | Writing and backpressure: `write()`, `'drain'` and `highWaterMark` | 4.4.04-writing-backpressure.md | 3 | 600 |
| 5 | A source that obeys backpressure, and four ways to connect two streams | 4.4.05-source-obeys-pipe.md | 3 | 440 |
| 6 | Transform streams and `objectMode`: stages that change the data | 4.4.06-transform-objectmode.md | 3 | 480 |
| 7 | `pipeline`: errors, cleanup, `finished` and `destroy` | 4.4.07-pipeline-errors.md | 3 | 620 |
| 8 | Cancellation and generators: `AbortSignal` and async generator stages | 4.4.08-cancel-generators.md | 3 | 320 |
| 9 | Streams you will meet next: `zlib`, files, HTTP bodies and Web Streams | 4.4.09-zlib-http-web.md | 3 | 360 |
| 10 | Guided lab A: the streaming export | 4.4.10-lab-streaming-export.md | 4 | 460 |
| 11 | Guided lab B: frame decoding and pricing as stream stages | 4.4.11-lab-frame-price-stages.md | 4 | 540 |
| 12 | Common mistakes and debugging clinic | 4.4.12-common-mistakes.md | 5 | 260 |
| 13 | Exercises (6) | 4.4.13-exercises.md | 6 | 150 |
| 14 | Interview (10) and quiz (9) | 4.4.14-interview-quiz.md | 7, 8 | 340 |
| 15 | Summary, cheat sheet, answer key | 4.4.15-summary-answer-key.md | 9, 10 | 430 |

Total **6,140** prose words (headings count), under the Part plan's 6,400 (deviation 6:
the last chapters landed at 6,977 to 7,000 after review fixes, so the plan leaves about
860 words of headroom to the 7,000 cap on purpose; 6,140 is within 10% of 6,400). Section
ceilings are +8% of the target (sum 6,630); writers land on target. Shape as 4.1 to 4.3:
seven core sections plus two (2 to 9), two labs, clinic, exercises, one questions file,
one answers file. **If the chapter lands over 6,900 after the writers return**, trim in
this order: 4.4.9's `ServerResponse` paragraph, 4.4.8's experimental `map` run, 4.4.5's
manual `pause`/`drain` variant. No core section may be merged away: each teaches one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.4/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, **no import of `acme-orders`**), each with a saved `*-output.txt`
(and `-output-run1.txt` where a number varies), a pasted `text` block equal to the saved
file line for line, a check script mapping every block to a file, and one `probe-*.sh` per
section that runs its examples twice (4.1 to 4.3 practice). Memory examples run as `env -u
NODE_OPTIONS node ...` and say so on the first output line. Examples build their chunks in
memory; none writes a file or opens a port except the one port-0 server of 4.4.9.

1. Why this matters, objectives, prerequisites (220). Scenario: Acme Orders' finance team
   asks for "all orders of the year as a CSV"; the first version builds one string of every
   order and the service's heap grows with the export, then a slower download (a consumer
   that reads at a trickle) makes the process hold every byte it produced while the client
   catches up; 4.3 left a frame decoder that "waits for more bytes" and a pool whose
   queue "has no bound": both promised to Chapter 4.4. State no number as a conclusion.
   Six questions, each run later: what is a stream and what kinds exist (4.4.2); how do
   you read one without losing data (4.4.3); what does `write()` returning `false` ask of
   you and what happens if you ignore it (4.4.4, 4.4.5); how do you change data in flight
   (4.4.6); what does `pipeline` do that `.pipe()` does not (4.4.7); how do you stop one
   early or bridge to another API (4.4.8, 4.4.9). Six objectives (choose a stream kind and
   chunk type; read in each mode; honour backpressure and say how you know it works;
   write a `Transform` with `flush`; use `pipeline` with an `AbortSignal` and explain what
   it cleans up; build a bounded export and a frame-decoding stage). Prerequisites as
   above. Chapter heading and `::: version` box: Node.js 26.14.0 (v26.15.1 current, pin
   kept: versions.md), TypeScript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test`
   only), Linux x86_64, 4 CPUs; **"the byte default `highWaterMark` is 65,536 on this
   platform (the docs: 16,384 on Windows; changed in v22.0.0) and `readable.read()`
   returns one buffered chunk per call since v26.0.0"** (older web text is wrong for this
   version); the `NODE_OPTIONS` sentence from 4.2.1 in one clause. No terms; no run
   output. The first paragraph of 4.4.2 or this section says once that Section 3.7.6 owns
   the general idea of backpressure and the Web Streams call (`pull`); this chapter owns
   the Node sense.

2. Streams, chunks and the four kinds (440). Motivation: a file, a socket and an HTTP body
   are bigger than you want in memory and arrive over time; 4.3's `Buffer` is one piece of
   it. Intuition: a water pipe with a tap (writable), a spring (readable), a filter
   (transform) and a pump that does both (duplex). Defines **Node.js stream** (an object
   that moves data in **chunks** between a producer and a consumer without holding all of
   it; an `EventEmitter`: Chapter 4.6 explains that class, here it means "has `.on`"),
   **chunk** (one unit a stream moves: a `Buffer` or string in a byte stream, any
   JavaScript value in `objectMode`), the four kinds **`Readable`**, **`Writable`**,
   **`Duplex`** (both sides independent: a socket), **`Transform`** (a `Duplex` whose
   output is computed from its input: gzip), with `PassThrough` named as the one that
   changes nothing, and **`objectMode`** (chunks are values, counted one each, `null` is
   reserved for "end"). Runs: `examples/4.4/kinds.mts` (facts 1, 2): the four classes and
   their `instanceof` relations, the `readable`/`writable` flags, the default marks (65536
   and 16) read with `getDefaultHighWaterMark`. Chunk sizes are **not** guaranteed:
   `Readable.from("hello")` gives one chunk (fact 2). What-if: `objectMode` changes the
   mark's unit (16 objects). Common mistake: assuming one `write()` is one chunk on the
   other side (4.3.7's framing again: a stream has no message boundaries). Trade-off:
   streams for big, slow or unbounded data; a `Buffer` or an array when it fits and you
   need all of it; the Web Streams API for code that must also run in browsers (3.7.6).
   Performance: a stream's cost is a few objects per chunk; the point is the bound, not
   speed. Security: unbounded input is a denial of service waiting to happen (forward
   Chapter 8.2). Testing: a stream test runs a real `pipeline` into a collecting
   `Writable`, not mocks. Terms: `Node.js stream`, `chunk`, `objectMode`, `Readable`,
   `Writable`, `Duplex`, `Transform` (one row each for `Node.js stream (Readable,
   Writable, Duplex, Transform)` and `chunk`, `objectMode`). Cross-references: 3.7.6, 4.3.2,
   4.3.7, Chapter 4.6.

3. Reading: flowing and paused modes, `'data'`, `'readable'` and `for await` (480).
   Motivation: three ways to take chunks out of a `Readable`; which loses data, which
   respects the consumer. Intuition: a tap that is off until you ask (paused) against a tap
   that runs until you close it (flowing). Defines **flowing mode** and **paused mode**
   (`readableFlowing` `null`/`true`/`false`; a `'data'` listener or `resume()` or `pipe`
   starts flowing; `pause()` stops it; `'end'` after the last chunk), **`'readable'` and
   `read()`** (you pull one chunk when you are ready; returns `null` when empty), **async
   iteration** (`for await` takes one chunk per loop turn and destroys the stream on
   `break` or error: cross-reference 1.6.6) and **`Readable.from`** (a `Readable` from any
   iterable or async iterable; `objectMode` on by default; one chunk per item; lazy,
   fact 9). Runs: `examples/4.4/read-modes.mts` (facts 2, 9): the `readableFlowing`
   sequence, `'data'` order and `'end'` then `'close'`, `'readable'` with `read()` (one
   chunk per call: `::: version` v26.0.0), `for await`, `break` destroying, `Readable.from`
   of a string against a `Buffer`, laziness (pulled 2). What-ifs: `resume()` with no
   listener **discards** the data (fact 2: run it, the book says "the chunks are gone");
   a `'data'` listener attached after an `await` on a stream that was already flowing
   (**only claim what a run shows**: the writer runs one such case or omits it); mixing
   `'data'` and `'readable'` listeners (named, **not run**). Common mistake: `data +=
   chunk` (string conversion per chunk breaks a split character: 4.3.4; fix
   `setEncoding("utf8")`, fact 2, run). Trade-off: `for await` for sequential
   consumption, `pipeline` for connections, `'data'` only when you also handle
   `write()`'s result (4.4.4). Performance: iteration costs one promise per chunk; fine
   for chunks of 64 KiB, noticeable for one-byte chunks (**not measured**: say so).
   Security: a reader that never reads leaves a socket stalled (named; 4.7). Testing:
   `Readable.from(array)` as the fake source of every test. Terms: `flowing mode / paused
   mode`, `Readable.from` (own rows). Cross-references: 1.5.5, 1.6.6, 4.3.4.

4. Writing and backpressure: `write()`, `'drain'` and `highWaterMark` (600). Motivation: a
   fast producer and a slow consumer: something has to wait, and if nothing says so, the
   bytes wait in your heap. Intuition: a loading dock with a trolley that holds 64 KiB; the
   driver stops loading when the trolley is full and resumes when it is empty. Defines
   **`write()`** (returns `true` while the internal buffer is below the mark, `false` once
   it reaches it; the chunk is **accepted either way**), **`highWaterMark`** (the size at
   which `write()` starts returning `false`: **a threshold, not a limit**), **`'drain'`**
   (emitted when the buffer has emptied after a `false`; the signal to continue),
   **backpressure (Node stream sense)** (the mechanism: `write()` returning `false` and
   `'drain'` tell the producer to stop and resume; Section 3.7.6 owns the general idea and
   the Web Streams `pull`, which asks the producer instead) and `writableLength` and
   `writableNeedDrain` as the numbers to watch. Runs: `examples/4.4/backpressure.mts`
   (fact 3): the 12-chunk loop printing `writableLength` per write, the `false` at the
   fourth, the `drain`; `end()` and `'finish'`; `examples/4.4/ignore-false.mts` (fact 4,
   `env -u NODE_OPTIONS`): 5,000 writes ignoring the return value (312.5 MiB queued, one
   write done, no error) against awaiting `'drain'` (65,536 bytes queued, about 19 MiB
   sampled): **the same loop, one `await`**. What-ifs: a larger mark (more buffered,
   fewer pauses; the book states only what a run shows), `objectMode` marks count objects
   (16), write after `end` (`ERR_STREAM_WRITE_AFTER_END`). Common mistake: not checking
   `write()`'s result (symptom: memory climbs until the consumer catches up or the process
   dies; diagnosis with `writableLength`; fix: `await once(sink, "drain")`, `events.once`
   named as "an awaited event, Chapter 4.6"). Trade-off: honour `false` always for
   unbounded sources; for a handful of small writes it does not matter. Performance:
   memory held is the cost, bounded by the mark plus one chunk. Security: **a client
   that stops reading must not be able to make the server buffer without bound**
   (docs quote: a socket that never drains "may lead to a remotely exploitable
   vulnerability"; paraphrase; forward Chapter 4.7 and 8.2). Testing: assert
   `writableLength` stays at or under mark plus one chunk with a stalled sink (no clock:
   4.4.10). Terms: `backpressure (Node stream sense)`, `highWaterMark`, `drain`.
   Cross-references: 3.7.6 (general idea), 4.3.6 (`arrayBuffers`; process memory fields
   are Chapter 4.10's, named).

5. A source that obeys backpressure, and four ways to connect two streams (440).
   Motivation: the writer side said stop; who listens? Intuition: a faucet with a float
   valve. Defines (no new row) the **`Readable` side of the contract**: `read()` is
   called when the consumer wants more, `push(chunk)` returns `false` when the buffer is
   at the mark and the source should stop pushing until `read()` is called again;
   `push(null)` ends; `.pipe()` automates it (`pause` on `false`, `resume` on `'drain'`).
   Runs: `examples/4.4/connect.mts` (fact 4, `bp2.mts`, `env -u NODE_OPTIONS`): one
   `Readable` class (3,000 chunks of 64 KiB, `read()` pushing until `push()` is `false`)
   connected to the slow sink four ways: `pipeline`, `.pipe()`, a manual `'data'` plus
   `pause()`/`'drain'`/`resume()`, and a naive `'data'` handler ignoring `write()`; per
   variant the produced-ahead maximum (1, 1, 1, 2,998 chunks) and the sampled peak
   (23 to 30 MiB against 188 MiB). The sampling uses an interval timer: **say the peaks
   are samples, one machine's**. What-if: the first `push()` returns `false` after one
   chunk because the chunk equals the mark; `push` after `false` is not refused
   (`readableLength` 20 with mark 16: `highWaterMark` is a threshold on both sides).
   Common mistake: a `read()` that pushes everything in a loop without checking `push()`'s
   result (the producer-side twin of ignoring `false`). Trade-off: `pipeline` or `pipe`
   unless you must inspect each chunk; manual only when you need to. Performance: one
   chunk ahead means the producer idles while the consumer works: the mark is the knob
   (**not measured**). Security: as 4.4.4. Testing: count produced-ahead (a deterministic
   shape). `::: version` box not needed.

6. Transform streams and `objectMode`: stages that change the data (480). Motivation:
   between a source and a sink data needs changing (text to rows, rows to JSON lines,
   bytes to orders) without collecting it. Intuition: a station on a conveyor belt that
   takes one parcel and puts one or several on the next belt. Defines **`Transform`**
   usage (the `transform(chunk, encoding, callback)` method; `callback(null, out)` or
   `this.push(out)` then `callback()`; `callback(error)` fails the stream; **never called
   in parallel**: the next chunk waits for the callback; `flush(callback)` runs once at the
   end to emit what is still held), the **two buffers** of a `Transform`
   (`writableHighWaterMark` input, `readableHighWaterMark` output; fact 5) and
   `readableObjectMode`/`writableObjectMode` set separately. Intuition for NDJSON: 4.3.7's
   delimiter framing, now run. Runs: `examples/4.4/lines.mts` (facts 5, 8): a line
   splitter (`StringDecoder` inside, so the euro sign split across chunks survives: run
   with the split) from bytes to string lines in `readableObjectMode`, a second stage
   `JSON.parse` to objects (NDJSON, Section 3.7.6 owns the term), `flush` for the last
   line without a newline, then the same input **without** `flush` losing it; the
   output side's mark 16; the no-reader `Transform` (fact 5: first `false` at the 7th
   write, 4 `transform()` calls). What-ifs: `callback` called twice (**not run**: named);
   `PassThrough` as a test tap. Common mistake: forgetting `flush`; a transform that
   decodes each chunk with `toString()` (4.3.4); pushing many outputs per input ignoring
   `push()` (bounded by one input chunk: **not run**, say so). Trade-off: `Transform` class
   for stateful stages, an async generator stage (4.4.8) for stateless mapping. Performance:
   one input at a time per stage: a slow stage throttles upstream by design. Security:
   cap what a stage may hold (a line splitter with no newline holds everything: the 1 MiB frame
   cap of 4.3.7 is the same idea; one sentence, a limit constant named). Testing: split the fixture
   at every offset (4.3.4's loop), the lab's tests. Terms: `Transform` is already owned
   (4.4.2); no new row except `flush` explained inside the `Transform` entry.
   Cross-references: 4.3.4, 4.3.7, 3.7.6 (NDJSON).

7. `pipeline`: errors, cleanup, `finished` and `destroy` (620). Motivation: streams fail
   (a bad row, a closed client, a full disk) and a failure in one stage must stop and free
   the others. Intuition: when one machine on the line stops, the line stops and every
   belt is emptied. Defines **`pipeline`** (`stream/promises` form: `await pipeline(src,
   ...stages, dest, { signal })`; connects with backpressure, on the first error or abort
   **destroys every stage** and rejects; resolves when the last stage finishes; a last
   stage that is an `async function` returns its value: fact 10, "observed"), **stream
   error handling** (an `'error'` event with no listener becomes an `uncaughtException`;
   `destroy(err)` ends a stream with an error and releases it; `'close'` is the final
   event; destroyed twice is harmless: **not run**), **premature close**
   (`ERR_STREAM_PREMATURE_CLOSE`: a stream closed before it finished its work) and
   **`finished`** (resolves or rejects when a stream is done or failed). Runs:
   `examples/4.4/pipe-vs-pipeline.mts` (facts 6, 7): the same three-stage line failing on
   the second row through `.pipe()` (only the failing stage destroyed, the source and sink
   open; an `uncaughtException` without a listener) and through `pipeline` (all three
   `error` and `close`, all `destroyed`, one rejection to `catch`); the success event
   order (observed); `finished` on a stream destroyed without an error: `Premature close`;
   a sink that destroys itself: `ERR_STREAM_PREMATURE_CLOSE`. What-ifs: pass `signal`
   (4.4.8); the callback form `pipeline(..., cb)` (named; the promise form is used). Common
   mistake: `src.pipe(a).pipe(b)` with one `'error'` listener on the last stream only (the
   others leak: fact 6); swallowing the rejection of a `pipeline` started without
   `await` (an unhandled rejection: 1.6.4; run it with `process.once("unhandledRejection")`
   or omit); forgetting that **the source is destroyed** so a `Readable` you meant to
   reuse is gone (`Readable.from` of a consumed array stream). Trade-off: always
   `pipeline` for connections of two or more streams; `.pipe()` only in code you do not own.
   Performance: cleanup is the point; **a leaked file descriptor or socket** is the cost
   of `.pipe()` (named; 4.5, 4.7). Security: a failed stage must release the client's
   socket (forward Chapter 4.7). Testing: the lab asserts `destroyed` on every stage after
   a failure (4.4.10, 4.4.11). Terms: `pipeline`, `stream/promises`, `finished`,
   `stream error handling` (one row each, the last one covering `destroy`, premature
   close). Cross-references: 1.6.4, 1.7.2, Chapter 4.6 (`error` event rule), Chapter 4.8
   (logging the rejection).

8. Cancellation and generators: `AbortSignal` and async generator stages (320).
   Motivation: the client went away; stop producing. Also: a stage is often just "for each
   item, do X". Intuition: a stop cord along the whole line. Uses (no new row) **`AbortSignal`**
   (1.7.5): `pipeline(..., { signal })` aborts and rejects `AbortError` (`ABORT_ERR`); a
   signal already aborted starts nothing; **async generator stages** (an `async function*`
   between streams takes the upstream as an async iterable and yields downstream; backpressure
   holds because the generator is pulled, 1.6.6), `Readable.from(asyncGenerator)` as a
   source (lazy: fact 9). Runs: `examples/4.4/abort-generators.mts` (facts 10, 11): a slow
   endless generator source aborted after a few chunks (`AbortError`, `ABORT_ERR`; chunks
   seen > 0 but **no wall-clock assertion**: the abort fires from a counter, not a timer, in
   the test version); a pre-aborted signal; the generator stage dropping and doubling
   (`[10, 30]`); `compose` and `Duplex.from` named with one run each (facts 11); the
   experimental `Readable#map(fn, { concurrency: 3 })` run once, **flagged**, completion
   order `2,3,4,5,1,6`, output order `1..6` (sets up exercise 5 and the lab's "one worker
   at a time" note). `::: version`: Stability 1 for `map`/`filter`; `compose` stable
   v24.0.0 and v22.17.0 (docs read). Common mistake: an abort that rejects and nobody
   catches (4.4.7); checking `signal.aborted` inside a generator instead of letting
   `pipeline` destroy it. Trade-off: generator stage for mapping and filtering, `Transform`
   class for stages with `flush` or state. Performance: a generator stage adds one promise
   per item (**not measured**). Security: a request-scoped signal bounds work per client
   (Chapter 4.7). Testing: abort from a counter in the data path, never `setTimeout`.
   Cross-references: 1.7.5, 1.6.6, 1.5.5.

9. Streams you will meet next: `zlib`, files, HTTP bodies and Web Streams (360). Motivation:
   a reader meets these streams in the next chapters; one run each shows they are the
   classes just learned. Intuition: the same pipe fittings, different appliances. Defines
   **`node:zlib`** (compression as `Transform`s: `createGzip`, `createGunzip`; the
   compression algorithm is named, not studied; the Chapter 4.2.3 note that zlib work
   runs on the libuv pool is cross-referenced) and **`Readable.toWeb` / `fromWeb`** (the
   bridge between Node streams and the Web Streams of Section 3.7.6: `toWeb` returns a
   `ReadableStream`, `fromWeb` a `Readable`; `Writable.toWeb`, `Duplex.toWeb` named). Runs:
   `examples/4.4/gzip.mts` (fact 12): 6,000 bytes to 53, magic `1f8b`, round trip, bad input
   `Z_DATA_ERROR` through a `pipeline` rejection; `examples/4.4/sources.mts` (facts 13,
   18): `fs.createReadStream` of this file (a `Readable`, mark 65536, "Chapter 4.5 owns
   `fs`"), a missing file `ENOENT`, a **port-0 `node:http` server** whose `req` is a
   `Readable` (200,000 bytes read with `'data'`) and whose `res` is **not**
   `instanceof Writable` yet takes `pipeline(..., res)` ("Chapter 4.7"; `::: version`
   "observed on 26.14.0"), then the Web Streams bridge both ways (chunks `a`,`b`; `hi`,
   ` there`). Common mistake: assuming `res instanceof Writable` (fact 13: the symptom is
   a `TypeError` in a helper that checks); decompressing untrusted input without a size
   cap (named; Chapter 8.2). Trade-off: Node streams for server code with `pipeline`;
   Web Streams where the API is web-standard (`fetch` bodies: Chapter 4.7); bridge at the
   boundary only. Performance: compression trades CPU for bytes (the lab's gzip shows
   the size on the real CSV: 4.4.10). Security: a decompression bomb (named). Testing:
   round-trip through `gunzipSync`. Terms: `node:zlib`, `Readable.toWeb / fromWeb` (own
   rows). Cross-references: 3.7.6, 4.2.3 (pool), Chapters 4.5 and 4.7.

10. Guided lab A: the streaming export (460). Files (fact 15): create
    `server/src/export/export-orders.mts`, `server/test/export-orders.test.mts` (4 tests),
    `server/bin/export-demo.mts`. Step 1 `csvChunks`: the async generator, the header via
    `exportOrdersCsv([])`, per-batch text cut after the header; **why a batch**: the core
    makes one string per call (its limit, said once); batch size is the unit of memory.
    Step 2 `exportOrders`: `Readable.from(csvChunks(...))`, optional `createGzip()`,
    `pipeline` with `{ signal }` (two explicit calls: the array overload fails `tsc`, fact
    10; show the one compiler error and the fix **if the writer hits it again**). Step 3
    the four tests: equality with `exportOrdersCsv(all)` for 10,000 orders at four batch
    sizes; gzip round trip (`1f8b`, `gunzipSync`); **stalled writer**: pulled stays at one
    batch (10 of 100,000) over 100 + 100 loop turns, assert `<= batchSize * 2` and equal on
    the second sample, then abort: `AbortError`, sink `destroyed`; **error in the middle**
    destroys the sink. How the tests avoid timing flakiness: no clock, no `setTimeout`;
    "stalled" is "no change over 100 loop turns (`setImmediate`)", which can miss only a
    **late** pull and never fails a correct implementation; the rejection assertion is
    attached before the abort (4.2.12 lesson); the sink and every stage are checked
    `destroyed`; `{ timeout: 30_000 }` is **not** needed (no pool) but a hung test is
    stopped by `node --test`'s own timeout (the writer adds one explicit per-test
    `timeout` if a run shows a hang). Step 4 the demo (fact 15): 200,000 orders, memory
    against stream, peak `heapUsed` 133 and 129 MiB against 29 and 29 (2 runs, saved,
    `env -u NODE_OPTIONS`), the same 6,288,936 bytes, **no speed claim** (1,008 and 1,073
    ms against 1,124 and 1,075). Checkpoint: `npm test` **333** (329 + 4), `npm run
    typecheck` exit 0, `node --test server/test/` 27. Pitfalls: `Readable.from` of a
    generator needs the generator to be pulled by a consumer (nothing runs at `exportOrders(...)`
    until `pipeline` pulls: a test must await it); the core's CSV is built per batch, so
    **the stream bounds the number of orders held, not the size of one batch**; the abort
    test would hang if the sink were not destroyed. Saved: `probe-lab-a.sh` (the test file
    twice, `npm test` once, counts printed; the demo twice).

11. Guided lab B: frame decoding and pricing as stream stages (540). Files (facts 14, 16):
    create `server/src/stream/frame-stream.mts`, `server/src/stream/price-stream.mts`,
    `server/test/frame-stream.test.mts` (4 tests), `server/test/price-stream.test.mts` (3
    tests). **`price-pool.mts`, `order-frame.mts` and the 4.3 tests are not edited.** Step
    1 `frameDecoder()`: a `Transform` whose input is bytes of any size and output is
    orders; it **wraps `createFrameDecoder`** (4.3.9 printed it; **the book says this is
    the "waits for more bytes" promise of 4.3.7 kept**); a thrown `FrameError` goes to the
    callback (the stream fails, the decoder stays failed: 4.3's "fails for good");
    `flush` rejects input that ends inside a frame (`pendingBytes() > 0`: **a stream that
    ends mid-frame is an error, not a silent stop**). Step 2 `frameEncoder()`. Step 3 the
    four tests (fact 14): same orders from one piece, from **every two-piece split** and
    from single bytes; 1,000-order round trip; an over-long header fails with every stage
    destroyed; input ending mid-frame rejects. Checkpoint: `npm test` **337**. Step 4
    `priceStream(pool, batchSize)`: collect, `runFrame(toFrame(encodeOrders(batch)))`,
    `done()` only after the pool answered, `flush` for the last batch; **explain why not
    `await` inside a loop**: the `Transform` calls `transform` one chunk at a time, so
    waiting for the pool *is* the backpressure. Step 5 the three tests (fact 16): totals
    equal `pool.run` (1,050 orders, batch 100, so `flush` runs), **queue depth** (stream:
    the deepest `queued` the sink saw is `<= 1`; 50 `runFrame` calls in a loop: `queued`
    is `jobs - size` = 48 at once), closed pool rejects and destroys. Checkpoint: `npm
    test` **340**, typecheck exit 0, three runs identical (prototype: 340 of 340 three
    times, 11.6 to 12.2 s). Honest note: **one worker at a time** (fact 16); the
    pool is not saturated; exercise 5 widens it; the experimental `map({ concurrency })`
    of 4.4.8 is the library shortcut and is **not used** in the lab (Stability 1). The
    frame bytes are copied by `encodeOrders` into an exactly sized `ArrayBuffer` and
    **transferred** (4.3.10: do not touch it after the call). How the tests avoid
    timing flakiness: no duration is asserted; pool size 2 and pools closed in `finally`;
    `{ timeout: 30_000 }` per pool test as in 4.2.10; the queue assertion compares counts,
    and the loop assertion (`jobs - size`) holds because 50 submissions run before any
    worker reply is handled (one synchronous loop: state it). Pitfalls: `totals[i]` is
    `number | undefined` under `noUncheckedIndexedAccess` (prototype uses `?? NaN`; the
    writer decides: throw instead and **say so**); `this.push` inside an async `.then`
    after the stream was destroyed is ignored (named; **not run**); the stage holds up to
    `batchSize - 1` orders at the end of input until `flush`. Saved: `probe-lab-b.sh`.

12. Common mistakes and debugging clinic (260). Four cases, each: broken code, symptom,
    diagnosis with a real run, fix: (a) **ignoring `write()`'s result** (facts 3, 4: 312.5
    MiB queued, `writableLength` as the clue, `await once(sink, "drain")`); (b) **`.pipe()`
    with an error** (fact 6: source and sink never closed; an `uncaughtException` with no
    listener; `pipeline`); (c) **`data += chunk`** in a `'data'` handler corrupting a
    split character (facts 2, 8: `setEncoding("utf8")` or a decoder; 4.3.4 pointer); (d)
    **`resume()` with no listener** or a `Transform` with no reader (facts 2, 5: data
    discarded or the line stalls after 7 writes; read the flags). Optional fifth if words
    allow: a `flush` that was never written (the last line silently lost, fact 8). Every
    case run into `examples/4.4/clinic/` with saved output. No new terms.

13. Exercises (150). Six, three tiers, each with a check: guided (1: a `Readable` class
    whose `read()` obeys `push()`; print how many chunks were produced when the consumer
    stalls; 2: a `Transform` that upper-cases lines, tested with a split at every byte),
    independent (3: a `Writable` sink with `final` that counts rows and bytes and
    `pipeline` the export into it; 4: the NDJSON variant of the export (one JSON object per
    order, `Transform` in `objectMode`) with the equality test), challenge (5: widen
    `priceStream` to `window` batches in flight while keeping output order, bounded
    in flight, and assert the pool's `queued` stays `<= window`; 6: cancel an export when
    the sink reports it is gone, using `AbortSignal` and `finished`, and assert no more
    orders are pulled after the abort). Solutions in the Answer Key (4.4.15). Files in
    `examples/4.4/exercises/` and `examples/4.4/solutions/` with saved outputs. No
    exercise opens a port or needs more than a few kilobytes except exercise 5's pool.

14. Interview (10) and quiz (9) (340). Questions only (as 4.3.13): interview, one
    follow-up each: (1) the four stream kinds and an example of each; (2) what
    backpressure is, in Node terms (`write()` `false`, `'drain'`); (3) what happens if
    you ignore it (the measured 312.5 MiB against about 19 MiB); (4) `highWaterMark`: what
    it counts and why it is not a limit; (5) `.pipe()` against `pipeline`; (6) how to write a
    `Transform` and when `flush` matters; (7) `objectMode`: when and the mark's unit; (8) how
    to stop a pipeline early (`AbortSignal`, what is destroyed); (9) how would you export a
    million orders without holding them (the lab); (10) Node streams against Web Streams and
    the bridge. Quiz 9 (answers in 4.4.15 only): code-reading with a stated mark (will
    `write()` return `false`?), an event-order question, a `readableFlowing` sequence, a
    `pipeline` failure state (which stages are destroyed), a chunk-boundary question
    (4.3.4 link), a number from a saved run (the 48 queued), a version question (the
    `read()` change), an `objectMode` mark question. `::: interview` marks the points
    interviewers probe.

15. Summary, cheat sheet, answer key (430). Summary paragraph, a one-page cheat sheet as a
    code block (stream kinds, modes, the backpressure contract, `pipeline` template with
    `signal`, `Transform` skeleton with `flush`, async generator stage, the memory
    picture), further reading with each URL marked fetched or not fetched, then the
    Answer Key: quiz answers with sections, the six exercise solutions (code in files, key
    shows the commands and the saved results), interview notes. Further reading
    (official docs and primary sources only): `https://nodejs.org/api/stream.html`
    (**fetched 2026-12-21 in three parts, by a small model; not every section read**),
    `https://nodejs.org/api/zlib.html` (**not fetched**), `https://nodejs.org/api/
    webstreams.html` (**not fetched**), `https://nodejs.org/api/events.html` (**not
    fetched**; Chapter 4.6), `https://streams.spec.whatwg.org/` (**not fetched**). Glossary
    rows are written by each section's session, not here.

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.4): Node.js stream
(`Readable`, `Writable`, `Duplex`, `Transform`); chunk; `objectMode` (4.4.2);
backpressure (Node stream sense) with `write()` returning `false`, `drain`,
`highWaterMark` (4.4.4); `pipeline`; `stream/promises`; `finished`; `Readable.from`
(4.4.3); `Readable.toWeb` / `fromWeb` (4.4.9); stream error handling (4.4.7); `node:zlib`
(gzip as a Transform; 4.4.9).

Term amendments to the Part plan table (taught here and nowhere else in Part 04; recorded
in decisions.md): `flowing mode / paused mode` (4.4.3: the Part plan lists no row for the
two modes; they are the first thing a reader must know to read a stream), `highWaterMark`
as its own row (4.4.4: the Part plan lists it inside the backpressure row; the glossary
carries the number 65,536 and the unit rule, so it is findable), `drain` as its own row
(4.4.4: the event is the second half of the contract). Explained inside rows above, not
rows of their own: `PassThrough`, `flush`, `write after end`, `writableLength`,
`writableNeedDrain`, `readableLength`, `premature close`, `destroy`, `autoDestroy`
(**observed only**), `AbortError`, `async generator stage`. Named only, never defined
(their owner is later): `EventEmitter` and `events.once` (4.6), `fs` and `createReadStream`
(4.5), `process.stdout` (4.5), `IncomingMessage`, `ServerResponse`, sockets (4.7), `fetch`
bodies (4.7), logging a stream error (4.8), `child_process` stdio (4.9), `process.memoryUsage`
fields beyond `arrayBuffers` (4.10), decompression bombs (8.2).

Existing glossary rows relied on (checked 2026-12-21): `backpressure` 3.7.6 (the general
idea; this chapter adds a "Node stream sense" row and says so), `Web Streams` 3.7.6,
`NDJSON` 3.7.6, `async generator` 1.6.6, `async iterable; async iterator;
Symbol.asyncIterator` 1.6.6, `for await...of` 1.6.6, `AbortSignal` 1.7.5, `cancellation`
1.7.5, `Buffer` and `StringDecoder` 4.3.2 and 4.3.4, `length-prefixed frame` 4.3.7,
`libuv thread pool` 4.2.3, `worker pool` 4.2.9, `transfer list` 4.2.6, `DataCloneError`
(1.3.6). No existing row for stream, chunk, `objectMode`, `highWaterMark`, `drain`,
`pipeline`, `finished`, `Readable.from`, `zlib` (grep on 2026-12-21: hits were only the 3.7.6
rows, the 4.1.4 `TTYWrap; PipeWrap` row naming "standard streams", and the 4.3 rows).

Glossary rows to add (one per owned term, sorted, in the section that defines it): `chunk`,
`Node.js stream (Readable, Writable, Duplex, Transform)`, `objectMode` (4.4.2);
`flowing mode / paused mode`, `Readable.from` (4.4.3); `backpressure (Node stream sense)`,
`drain`, `highWaterMark` (4.4.4); `finished`, `pipeline` and `stream/promises` (one row),
`stream error handling` (4.4.7); `node:zlib`, `Readable.toWeb / fromWeb` (4.4.9). **13
rows.** Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): generators 1.5.5; async generators,
`for await` 1.6.6; promises and unhandled rejection 1.6.4; `AbortSignal`, cancellation
1.7.5; errors 1.7.2, 1.7.3; Web Streams, NDJSON, backpressure (general) 3.7.6; the thread
pool 4.2.3 (zlib work); worker pool 4.2.9 to 4.2.11; `runFrame`, transfer 4.3.10 and
4.2.6; split characters 4.3.4; frames 4.3.7; `createFrameDecoder` 4.3.9; `arrayBuffers`
4.3.6; the loop probe 4.1.11; `node:test` 1.1.7. Forward references only (one plain
sentence, "Chapter"): 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 7.2, 8.2 (check the titles of 7.2
"REST Resource Design, Pagination & Filtering" and 8.2 "Injection & Input Handling" in the
progress table).

## Lab

Part plan row 4.4 is followed with the deviations below. `acme-orders` after 4.4 (no new
dependency; `package-lock.json`, `package.json`, `README.md` unchanged; nothing under
`web/` or `web-next/` changes; the existing test glob and `tsc -p server` already cover
`server/`):

Lab A (4.4.10): creates `server/src/export/export-orders.mts`,
`server/test/export-orders.test.mts` (4 tests), `server/bin/export-demo.mts`. Test count
after: **333** (329 + 4); `node --test server/test/` 27.

Lab B (4.4.11): creates `server/src/stream/frame-stream.mts`,
`server/src/stream/price-stream.mts`, `server/test/frame-stream.test.mts` (4),
`server/test/price-stream.test.mts` (3). Test count after the frame tests **337**, after
the pricing tests **340** (prototype: 340 of 340 three times, 11.6 to 12.2 s, `npm run
typecheck` exit 0, `node --test server/test/` 34). **The prototype's files are in the
scratch copy and are not copied into the repo**: the section writers write the lab files
afresh into `acme-orders/server/`, re-run, and replace any figure that differs. The
Part plan's formula (306 + tests) was superseded by the real baseline 329 after 4.3.

Must already exist (inspected 2026-12-21; all true): `server/src/codec/order-frame.mts`
exporting `encodeOrder`, `encodeOrders`, `toFrame`, `createFrameDecoder`, `FrameError`,
`FrameOrder`, `server/src/workers/price-pool.mts` with `createPricePool`, `run`,
`runFrame`, `stats` (`queued`), `close`, the core `exportOrdersCsv` and `Order`,
`orderId`, `sku`, `tenantId` exported from `"acme-orders"`.

Examples (`examples/4.4/`, none imports `acme-orders`; each with saved `*-output.txt` and
`-output-run1.txt` where a number varies): `kinds.mts`, `read-modes.mts`,
`backpressure.mts`, `ignore-false.mts` and `connect.mts` (both `env -u NODE_OPTIONS`),
`lines.mts`, `pipe-vs-pipeline.mts`, `abort-generators.mts`, `gzip.mts`, `sources.mts`,
`clinic/`, `exercises/`, `solutions/`, and one `probe-*.sh` per section. Ports: none fixed;
one port-0 server in `sources.mts`; ports **3631 to 3634** reserved, unused. Every script
runs under `timeout`.

### Deviations from the Part plan (record in decisions.md)

1. **The export streams CSV through the core, not NDJSON.** The Part plan row says "a
   `Transform` to NDJSON" and "core `export-csv` for the format row". The lab reuses the
   core's `exportOrdersCsv` per batch (header cut after the first call) so the test can
   assert **equality with the in-memory CSV** for 10,000 orders, which is a stronger test
   than a made-up NDJSON format. NDJSON is run in 4.4.6 (a line splitter and a JSON stage)
   and is exercise 4.
2. **Two extra lab pieces: `frame-stream.mts` and `price-stream.mts`** (not in the Part
   plan row), to keep the promises of 4.3.7 ("Chapter 4.4: frames as chunks"), 4.3.10
   ("backpressure is the remedy" for the unbounded pool queue) and 4.3.4. `price-pool.mts`
   is **unchanged**; no 4.1 to 4.3 file or test is edited.
3. **The gzip stage is `createGzip()` in `pipeline`, as the Part plan says ("optional
   gzip")**; the export tests run it, but gzip is not a `Transform` the book writes.
4. **Test baseline 329, not 306 + n** (as 4.2 and 4.3 recorded). After 4.4: **340**.
5. **`readable.map`, `filter` and the other operators are Stability 1 (Experimental)**:
   named, one flagged run of `map({ concurrency })`; **not used in the lab**.
6. **Budget 6,140 words, under the Part plan's 6,400**, to leave room for review fixes
   (the last chapters landed at 6,977 to 7,000). Fifteen sections; two labs.
7. **`ServerResponse` is not `instanceof Writable`** (fact 13): the Part plan's table says
   "4.4 uses `IncomingMessage` as a source of chunks with one sentence"; the chapter says
   one sentence about `res` too because a reader will write `res instanceof Writable`. No
   other 4.7 content moves here.
8. **Observed-only statements**: the event order of `close`, `autoDestroy` and the mark of
   `Readable.from` are not in the docs read; every such sentence says "observed on 26.14.0".

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 15 sections (see table); mapping as 4.1 to 4.3 (two labs, clinic,
  exercises, one questions file, one answers file).
- Lab pieces: `export-orders.mts` (CSV via the core, batches), `frame-stream.mts`,
  `price-stream.mts`; tests 4 + 4 + 3; counts 333, 337, 340.
- The pricing stage waits for the pool per batch (one batch in flight); widening it is
  exercise 5.
- Tests assert shapes (counts, equality, `destroyed`, `queued`), never a duration; the
  "stalled" check is "unchanged over 100 loop turns".
- Memory examples run with `env -u NODE_OPTIONS`; no test allocates more than a few
  kilobytes beyond the 10,000-order export.
- Two `pipeline` calls instead of the array overload (the `tsc` error of fact 10).

## Versions

Rows of course/versions.md the `::: version` box uses (4.4.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6, tsx
4.23.15 (`npm test` only). New values taken from runs and the docs, to be added by the
4.4.1 writer as a "Runtime facts checked locally (Chapter 4.4, 2026-12-21, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it:
`stream.getDefaultHighWaterMark(false)` 65536 and `(true)` 16 (`node -p "require('node:
stream').getDefaultHighWaterMark(false)"`) and the docs history (default bumped in
v22.0.0; 16,384 on Windows; page v26.15.1, `https://nodejs.org/api/stream.html`);
`readable.read()` returns one chunk per call since v26.0.0 (docs History); `Readable.toWeb`
and `fromWeb` and `compose` marked stable in v24.0.0 and v22.17.0 (docs History); `map`
and `filter` Stability 1 - Experimental (docs). No new tool is installed.

Version-sensitive facts to flag with `::: version`: the byte default mark and its history
(4.4.1, 4.4.4); the `read()` change (4.4.3); the Stability of the operators and the
stable `compose`, `toWeb`, `fromWeb` (4.4.8, 4.4.9); `ServerResponse` is not a `Writable`
(4.4.9: observed); the `Readable.from` mark of 1 (4.4.3: observed); gzip sizes (4.4.9: this
version's zlib).

## Docs

Fetched 2026-12-21 through the egress proxy (WebFetch, summarised by a small model; the
page is 228,781 characters, read in three parts of up to 100,000 characters **with
specific questions**: **read only in the parts named; re-fetch what you quote**):
`https://nodejs.org/api/stream.html` (200, page "Node.js v26.15.1", Stability 2 -
Stable). Read: the `writable.write()` return-value text and the "remotely exploitable"
warning for sockets, the "Buffering" definition of `highWaterMark` ("a threshold, not a
limit"; bytes, objects or UTF-16 code units), `readable.pipe` ("not closed
automatically ... memory leaks"), `stream.pipeline` (abort: `destroy` with an
`AbortError`; destroys all streams except those that already ended; dangling
listeners), the History entries for `readable.read()` (v26.0.0), the default
`highWaterMark` (v22.0.0; `getDefaultHighWaterMark` v19.9.0 and v18.17.0; 16 for
`objectMode`, 65536 non-Windows and 16384 Windows), `Readable.from` (`objectMode` true by
default), `stream.finished` options and history, `Duplex.toWeb`, the stability of `map`
and `filter` (Experimental), the stable marking of `compose`, `toWeb` and `fromWeb`
(v24.0.0, v22.17.0), `_transform` never in parallel and the Transform-without-reader
warning, `_flush` before `'end'`, `destroy()` and the `_read` error rule. **Not read**
(the summariser did not reach or report them): `autoDestroy`, `emitClose`, the `'close'`
and `'error'` event ordering, `Readable.from`'s highWaterMark, `readable.setEncoding`
text, `stream.compose` body text, `Duplex.from`, `stream/consumers`, `cork`/`uncork`,
`stream.setDefaultHighWaterMark`. Not fetched: `https://nodejs.org/api/zlib.html`,
`https://nodejs.org/api/webstreams.html`, `https://nodejs.org/api/http.html`,
`https://nodejs.org/api/fs.html`, `https://streams.spec.whatwg.org/`.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.3.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in the plan is one session's observation.
  Run each example into a saved file and print what the run printed. If a fact does not
  reproduce, say what the run showed and record it in the progress log. Memory peaks
  are **samples** (interval timer or per-write): print one saved run and say which
  numbers vary.
- **`NODE_OPTIONS` first**: `echo "$NODE_OPTIONS"`; memory probes as `env -u NODE_OPTIONS`;
  `timeout 60` on every run. Never `pkill`; bounded waits; no bare `wait`.
- **No unmeasured claims.** No "streams are faster", "gzip is cheap", "generators are
  slower", "a bigger mark is faster", Windows or macOS or other versions. Where the plan
  says "not measured", say so in the text.
- **Docs quotes**: re-read the docs page section for each quote (Docs lists what was not
  read); paraphrase in your own words; the event order of `close`, `autoDestroy` and the
  mark of `Readable.from` are **observed**, not documented here.
- **State a cause as fact only when a saved run shows it**: "the output side filled
  first, then the input side" is a reading of `readableLength` 4 and `writableLength` 17
  (fact 5), not a claim about internals.
- Pasted blocks equal saved output line for line; the `$ node examples/4.4/x.mts` line is
  the convention; lines that vary are named in the text. Examples do not import
  `acme-orders`. Lab code imports the core only through `"acme-orders"` and `#lib/*`.
- Tests assert bytes, shapes and error names; never an exact time. Every `assert.rejects`
  that watches a rejection a call will cause is attached **before** the call (4.2.12);
  every pool is closed in `finally`.
- Do not teach: `fs` (4.5), `EventEmitter` internals (4.6), HTTP servers (4.7), sockets
  (4.7), `child_process` (4.9), hashing (Part 08), Web Streams internals (3.7.6).
  `events.once` is used as "an awaited event (Chapter 4.6)".
- `check-refs`: forward references to Chapters 4.5 to 4.11, 7.2 and 8.2 are expected
  (use "Chapter", not "Section"); the section numbers 4.4.1 to 4.4.15 are written in this
  chapter and resolve; 4.3.x and 4.2.x are written. 4.1 to 4.3 are closed: do not edit
  them (the 4.3.7 pointer "NDJSON is Chapter 4.4" is satisfied by 4.4.6).
- Glossary: update `course/glossary.md` in each section's session, sorted; the 13 rows
  above. The first section writer adds the runtime-facts block to `course/versions.md`;
  no other section edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter
  hard cap is 7,000 prose words. Wrap prose at 88 columns. Code lines at most 90
  characters (shell included). At most 25% bullets and tables per teaching section; the
  cheat sheet is a code block.

## Risks

- **Memory peaks are samples** (facts 4, 15): they vary by a few MiB per run; the book
  prints one saved run and states the shape (about 19 MiB against 312.5 MiB; 29 against
  about 130 MiB); no test asserts a heap size.
- **The stall test's "100 loop turns"** (fact 15) is a heuristic for "nothing more is
  pulled"; it can only pass by mistake if a late pull occurs after the second sample, which
  a correct implementation never does; it must not be replaced by a timer.
- **`Readable.from`'s mark of 1 and the 10-orders-pulled figure** depend on this Node.js
  version's internals; the test asserts `<= 2 batches` (a bound), the book prints the
  observed 10.
- **The pricing stage uses one worker at a time** (fact 16): a reader expecting
  throughput will be surprised; the section says so and exercise 5 and the experimental
  `map` show the way; **no speed-up is claimed**.
- **`readable.map` and `filter` are experimental**: a later Node.js may change them;
  flagged `::: version`; not in the lab.
- **`ServerResponse` is not a `Writable`** (fact 13): reality contradicts a common claim;
  the book prints the run and defers to Chapter 4.7.
- **The docs were read through a summariser in parts** (Docs): the writers re-fetch the
  pages they quote, and every sentence about event order says "observed".
- **`pipeline` typing** (fact 10): the array-plus-options overload fails `tsc`; the lab
  uses explicit calls and says why.
- **Pool test stability**: the queue assertions use counts that hold because submissions
  precede replies (a synchronous loop); a hung pool fails by `timeout`; every pool is
  closed in `finally`.
- **Test duration**: `npm test` about 12 s (4.3: 12 s): the 3 new files add about 1 s (the
  10,000-order export runs four times: 0.4 s); no concern.
- **Scratch-copy artefact**: a copy of `acme-orders` without `web-next/node_modules` fails
  5 unrelated tests; the writers use the repo itself.
