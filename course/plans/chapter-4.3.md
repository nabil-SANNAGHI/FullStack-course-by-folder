# Chapter 4.3 — Buffers, Encodings & Binary Data

Status: approved (automatic, 2026-12-20)

Part: 04. Prerequisites: 4.1 (the `server/` package 4.1.10, the loop probe 4.1.11, the
libuv pool 4.1.4: "a block of bytes" was named there), 4.2 (the transfer list and the
detached `ArrayBuffer` 4.2.6, `postMessage` and the structured clone 4.2.5, the worker
pool and its lab 4.2.9 to 4.2.11: this chapter changes `price-pool.mts`), 1.4.6 (UTF-16
code units, code points, `TextEncoder` and `Buffer.byteLength` shown once, U+FFFD and
`toWellFormed`), 1.5 (iterables: `for...of` over a `Buffer` yields bytes), 1.3.6
(`structuredClone`), 1.7.2 and 1.7.3 (errors, `cause`), 1.1.7 (`node:test`). Forward only
(one plain sentence each, no teaching; "Chapter", not "Section"): Chapter 4.4 (streams:
where chunks of buffers come from), 4.5 (`fs`: a file read returns a `Buffer`; `node:os`),
4.7 (sockets and HTTP bodies are bytes; `Content-Length` counts bytes), Part 07 (Chapter
7.2: pagination design behind a cursor), Part 08 (Chapter 8.11: `node:crypto`, signing a
cursor, `randomBytes`; Chapter 8.2: validating untrusted input).

## Scope

What a byte sequence is in JavaScript and what Node.js adds to it. Four layers, each
introduced when the previous one cannot answer the next question: the `ArrayBuffer` (a
block of raw bytes with a fixed length), a typed array or `DataView` (a typed window onto
it, a **view**), `Buffer` (Node's subclass of `Uint8Array` with encodings, number
readers and an allocation pool) and the strings the bytes stand for (**encodings**:
`utf8`, `utf16le`, `latin1`, `ascii`, `hex`, `base64`, `base64url`; what a decoder does
with invalid bytes and with a character cut in two by a chunk boundary). Then numbers in
bytes (**endianness**, `readUInt32BE`, `DataView`), copy against share (`subarray`,
`slice`, `concat`, `Buffer.from`), allocation (`alloc`, `allocUnsafe`, the pool, memory
that is not on the V8 heap), a **length-prefixed frame** with a parser that survives
partial input, and what happens to a `Buffer` when it crosses a thread boundary (the
claim 4.2.6 made from the docs and never ran). It ends in a binary order codec, base64url
cursors and the second entry point of the pricing pool, `runFrame`.

Out of scope, named in one sentence at most: streams and `Readable`/`Writable`/`Transform`
(Chapter 4.4: this chapter feeds a parser "chunks" from an array and says where real chunks
come from), `fs` beyond "a file read gives a `Buffer`" (4.5; the examples build their bytes
in memory and write no file), sockets and HTTP bodies (4.7), `node:crypto` (`randomBytes`
and `randomUUID` printed once to show that they return a `Buffer` and a string: Part 08,
Chapter 8.11), signed or encrypted cursors (Chapter 8.11), pagination design (Chapter 7.2),
`Blob` and `File` (exist, run once: a `Blob` of a string has `size` 6; named only),
`buffer.transcode` (run once, named), `buffer.isUtf8` and `isAscii` (run, one clause),
`SharedArrayBuffer` and `Atomics` (4.2.7: one sentence), resizable `ArrayBuffer`
(`maxByteLength`, `resize`: not run, named at most), `Uint8Array.prototype.toBase64`,
`toHex` and `Uint8Array.fromBase64` (they exist on 26.14.0, `typeof` printed `function`
for all three: named in one sentence, **not run**, ECMAScript status not fetched),
`Buffer.prototype.slice` (legacy; shown once), the legacy `new Buffer()` (deprecation
DEP0005 printed once on stderr: named only), `Float16Array` and `BigInt64Array`
(BigInt64 appears once with `readBigUInt64BE`; `Float16Array` not run), `process.
memoryUsage()` beyond the `external` and `arrayBuffers` fields (Chapter 4.10 owns the
rest), `--max-old-space-size` (4.11), Windows and macOS (only Linux x86_64 run),
Node.js versions other than 26.14.0 (26.15.1 exists, docs page read is v26.15.1; not
run), `string_decoder` for `utf16le`, `base64` and `hex` (exists; only `utf8` run), full
ICU against small ICU (`TextDecoder` labels other than `utf-8`, `utf-16le` and `latin1`:
not run; the docs section for `util.TextDecoder` was **not read**, see Docs).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`. Nothing in
this chapter allocates until a heap limit stops it, but the memory probes read
`process.memoryUsage()`, so they run as `env -u NODE_OPTIONS node ...` (the 4.2
convention; the saved output's first line says so). `Buffer.alloc(8 GiB)` **succeeded**
here without growing RSS (fact 12): do not turn the "limits" example into a test, and
never touch such a buffer. No test in `npm test` allocates more than a few kilobytes.

## Verified facts already in hand

Every item below was run on 2026-12-20 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh &&
nvm use 26`; `node -v` printed `v26.14.0`), Linux x86_64, 4 CPUs, in scratch folders
outside the repo (`.../scratchpad/p43` for the probes; `.../scratchpad/ao43` for a copy of
`acme-orders` made as in 4.2: `tar` without `node_modules`, `cp -al` of both
`node_modules` folders; `ls node_modules | wc -l` printed 56). Each probe ran at least
twice; where two runs are given they are run 1 / run 2, and "identical" means `cmp` found
no difference (`rel`, `pool`, `enc`, `tx`, `misc` probes; `num` differed only in one
uninitialised read, fact 12; `cc` and `mem` timings differ). None of this is book text: every section writer re-runs the
item into a saved file and replaces any number that differs. Timings are one machine's.

1. **Views and sharing** (4.3.2; `rel.mts`, identical). `new Uint8Array(ab)`,
   `Buffer.from(ab)` and `Buffer.from(u8.buffer, u8.byteOffset, u8.length)` **share** the
   memory (`b.buffer === ab` `true`; `b[0] = 99` showed in `u[0]`). `Buffer.from(buffer)`,
   `Buffer.from(uint8array)` and `Buffer.from(string)` **copy**. `buf.subarray(2, 5)` and
   `buf.slice(2, 5)` (a `Buffer` method, legacy: the docs read say "only exists for legacy
   compatibility", `subarray` "should be preferred"; no runtime warning seen) **share**
   (`sub[0] = 200` and `sl[0] = 77` both showed in `b[2]`); `Uint8Array.prototype.slice`
   **copies** (`u.slice(0, 3)` then `u2[0] = 1` left `u[0]` 99). The subarray had
   `byteOffset` 2, `length` 3, `buffer === ab`. `b instanceof Uint8Array` `true`,
   `Object.getPrototypeOf(Buffer.prototype) === Uint8Array.prototype` `true`,
   `Object.prototype.toString.call(b)` `[object Uint8Array]`, `b.constructor.name`
   `Buffer`, `ArrayBuffer.isView(b)` `true` and for a `DataView` `true`. `Float64Array`
   of 2: `BYTES_PER_ELEMENT` 8, `byteLength` 16, `length` 2. `new Int32Array(new
   ArrayBuffer(7))`: `RangeError: byte length of Int32Array should be a multiple of 4`;
   `new Int32Array(ab, 1)`: `RangeError: start offset of Int32Array should be a multiple
   of 4`. An `Int32Array` over bytes 99,2,3,4... reads host order (little endian here).
   `Buffer.isBuffer(new Uint8Array(1))` `false`. `new Uint8Array(4).fill(3)` and
   `Uint8Array.of(256 + 7)[0]` 7 (wraps), `Uint8ClampedArray.of(300)[0]` 255, writing
   `u[5]` of a 2-element array is ignored (`undefined`). `buf.length = 1` throws
   `TypeError: Cannot set property length ... which has only a getter` (in the probe, as
   a strict module).
2. **The pool** (4.3.6; `pool.mts`, identical). **`Buffer.poolSize` printed 65536**, not
   8192: the docs page read (v26.15.1) says "v26.3.0 raised the default from 8192 to
   65536" (deviation 1). `Buffer.from("a")` at the start of a script already had
   `byteOffset` 1936 (Node's own start-up used 1,936 bytes of the slab: the offset
   differs by what ran before: 2,024, 2,408 in other probes; say "observed"); the next
   allocations had offsets 1944, 1960, 1976 (8-byte aligned: a 10-byte request
   advanced 16). `buf.buffer.byteLength` of a pooled `Buffer`: **65600** (poolSize + 64;
   the extra 64 bytes are not explained in the docs read: say "observed, cause not
   investigated"). `Buffer.alloc(10)`: own `ArrayBuffer`, `byteOffset` 0, `byteLength`
   10; `Buffer.allocUnsafe(10)` twice shared one `ArrayBuffer`; `Buffer.allocUnsafeSlow(10)`
   own, 10 bytes. The docs (read): the pool is used only when `size < Buffer.poolSize
   >>> 1` (32,768 here) by `allocUnsafe`, `from(array)`, `from(string)` and `concat`,
   never by `alloc`. Run: `allocUnsafe(poolSize >>> 1)` had `byteOffset` 0 and
   `buffer.byteLength` 32768 (not pooled), `allocUnsafe(poolSize)` 65536.
   `Buffer.from([1,2,3])` was pooled (65600, offset 2408), `Buffer.from("x".repeat(5000))`
   too (65600). `new Uint8Array(10).buffer.byteLength` 10. `Buffer.alloc(-1)`:
   `RangeError [ERR_OUT_OF_RANGE]: The value of "size" is out of range. It must be >=
   0 && <= 9007199254740991. Received -1`. `Buffer.from(1)`: `TypeError
   [ERR_INVALID_ARG_TYPE]`. `Buffer.alloc(8)` zeros; `Buffer.alloc(4, 0x41)` `41 41 41
   41`; `Buffer.alloc(5, "ab")` `61 62 61 62 61`.
3. **Pool retention** (4.3.6, clinic; `mem.mts`, 2 runs, `env -u NODE_OPTIONS`). 1,000
   `Buffer.from("x")` shared **1** distinct `ArrayBuffer`; a one-byte `subarray` of a pooled
   `Buffer` keeps a 65,600-byte `ArrayBuffer` reachable (`.buffer.byteLength` 65600).
   Consequence for transfer: fact 16.
4. **`allocUnsafe` is not zeroed** (4.3.6; `leak.mts`, 2 runs; the output prints counts,
   never bytes). Across 200 `Buffer.allocUnsafe(64)` calls **9,578 and 9,263** bytes were
   non-zero (so the same code prints different numbers each run: say so); across 200
   `Buffer.alloc(64)` calls **0**. The first 40 bytes of one `allocUnsafe(40)` printed as
   latin1 looked like pointer-sized integers (`"\u0011\u00dc\u00cf)\f\u0000\u0000"`):
   leftover memory of this process, not secrets. Do **not** paste such a dump: print
   counts only (deviation 6). Claim to avoid: "a later request can read an earlier
   request's data" was **not** shown; say what the run shows (stale bytes of the process
   memory) and what the docs say (the docs, read, warn about the content of new
   `allocUnsafe` buffers: quote only after re-reading that page section, which this plan
   read only through the summary above).
5. **Sizes and memory** (4.3.6; `mem.mts`, 2 runs, `env -u NODE_OPTIONS`; MiB).
   `process.memoryUsage()` at start: `rss` 60.6, `heapUsed` 7.5, `external` 6.7,
   `arrayBuffers` 2.3. After `Buffer.alloc(200 * 1048576)`: `rss` **61.0**, `heapUsed`
   7.6, `external` 206.7, `arrayBuffers` 202.3 (**the bytes are outside the V8 heap and
   not yet resident**: zero pages are mapped lazily; "observed here, Linux"). After two
   more 200 MiB buffers: `external` 606.8, `arrayBuffers` 602.3, `rss` 62.5.
   `allocUnsafe(200 MiB)` took 0.05 ms and `alloc(200 MiB)` 0.02 ms (both lazy here, so
   the zero-fill cost is **not visible at this size**: do not claim "alloc is slower",
   say what ran). `buf.toString("latin1")` of 200 MiB: `rss` +200 (262.5), `external`
   806.8, `heapUsed` unchanged 7.8 (a one-byte string stored off-heap: say "observed").
6. **Limits** (4.3.6; `pool.mts`, `mem.mts`). `buffer.constants.MAX_LENGTH` printed
   **9007199254740991** (2^53 - 1), `MAX_STRING_LENGTH` **536870888** (2^29 - 24, in UTF-16
   code units, per the docs read). `Buffer.alloc(2**31)`, `2**32` and `2**33` (8 GiB)
   all **succeeded** (lazy zero pages; never touched; saved output prints `length` only).
   `Buffer.alloc(2**53)`: `ERR_OUT_OF_RANGE`; `Buffer.alloc(2**40)`: `RangeError: Array
   buffer allocation failed` (no `code`). A 536870888-byte buffer decoded with
   `toString("latin1")` worked. The docs read give no value for `MAX_LENGTH`: say "the
   value this run printed; the docs say it varies by platform and version" only if the
   writer reads that sentence (not read here).
7. **Encodings** (4.3.3, 4.3.4; `enc.mts`, identical). Text `"caf\u00e9 \u20ac \u{1F44D}"`:
   `length` 9, 8 code points, UTF-8 **14** bytes (`636166c3a920e282ac20f09f918d`), UTF-16LE
   **18** bytes (`630061006600e9002000ac2020003dd84ddc`), `Buffer.byteLength` 14,
   `TextEncoder().encode` 14. `latin1` encode of that text keeps each code unit's low
   byte: `636166e920ac203d4d` (9 bytes; `\u20ac` became `ac`, the two halves of the thumbs
   up became `3d` and `4d`); `ascii` encode gave the **same** bytes. Decoding `[0xe9,
   0x41]`: `ascii` `"iA"` (high bit dropped: 0xe9 to 0x69), `latin1` `"éA"`. The docs
   (read) list the encodings `utf8` (alias `utf-8`, default), `utf16le`
   (`utf-16le`, `ucs2`, `ucs-2`), `latin1` (`binary`), `base64`, `base64url`
   (added v15.7.0 and v14.18.0; "omits padding" when encoding; accepts both alphabets
   when decoding), `hex`, `ascii`; case-insensitive. `Buffer.isEncoding("utf-8")` `true`,
   `("utf32")` `false`; `Buffer.from("x", "utf32")`: `ERR_UNKNOWN_ENCODING: Unknown
   encoding: utf32`.
8. **Invalid input** (4.3.3, 4.3.4; `enc.mts`). `Buffer.from([0x61,0xff,0x62,0xe2,0x82,
   0x63]).toString()` printed `a\ufffdb\ufffdc` (code points `61 fffd 62 fffd 63`: the
   truncated `e2 82` became **one** U+FFFD, as the docs read say for "maximal invalid
   subsequence" in `Buffer.stringLength`; say "observed" for `toString`); re-encoding
   gave `61efbfbd62efbfbd63`: **the original bytes are gone** (lossy). `isUtf8` `false`
   and `true`, `isAscii` `true` and `false` (`node:buffer`; not in the docs read: say
   "observed"). `new TextDecoder("utf-8", { fatal: true }).decode(bad)`: `TypeError
   [ERR_ENCODING_INVALID_ENCODED_DATA]: The encoded data was not valid for encoding
   utf-8`. A UTF-8 BOM `ef bb bf 41`: `TextDecoder` default `"A"` (stripped), with
   `ignoreBOM: true` `"\ufeffA"`, `Buffer#toString()` `"\ufeffA"` (**kept**).
   `new TextDecoder("latin1").encoding` printed `windows-1252` (the WHATWG label rule:
   not the same as Node's `latin1`; say "observed"). `transcode(Buffer.from("café"),
   "utf8", "latin1")` gave `63 61 66 e9`. `Buffer.byteLength("aGVsbG8=", "base64")` 5,
   `("abcd", "hex")` 2.
9. **Chunk boundaries** (4.3.4; `enc.mts`, `misc.mts`, `cc.mts`, identical). The euro sign
   (`e2 82 ac`) split 1 + 2 bytes: `chunk.toString()` per chunk then joined printed
   `"\ufffd\ufffd\ufffd"` (three characters, the docs read do not say "three"); a
   `StringDecoder("utf8")` gave `"€"` (`write` returns `""` for the held byte);
   `TextDecoder` with `{ stream: true }` gave `"€"`; `Buffer.concat(chunks).toString()`
   gave `"€"`. The thumbs up (4 bytes) split 1/1/2: `write` returned `""`, `""`, `"👍"`
   and `end()` `""`. A decoder fed `e2 82` and then `end()`: `"\ufffd"` (docs read:
   incomplete sequences replaced by the substitution character). `"€".repeat(1000)` (3,000
   bytes) decoded naively in 4-byte pieces: length **1750** instead of 1000 with
   **1250** U+FFFD (deterministic: use these). The docs (read) say since v8.0.0 each
   invalid character is one replacement character and the decoder can be reused after
   `end()`.
10. **Hex and base64** (4.3.4; `enc.mts`, identical). `[0xfb,0xff,0xfe,0x01]`: hex
    `fbfffe01`, base64 `+//+AQ==`, base64url `-__-AQ`. `"a"`: `YQ==` and `YQ`; `"ab"`
    `YWI=`; `"abc"` `YWJj` (no padding). `Buffer.from("-__-AQ", "base64")` and
    `Buffer.from("+//+AQ==", "base64url")` both gave `fbfffe01` (**either alphabet is
    accepted when decoding**). `Buffer.from("abc", "hex")` gave `ab` (stops at the odd
    nibble), `Buffer.from("zz12", "hex")` gave **empty**, `Buffer.from("!!!!", "base64")`
    length 0, `Buffer.from("aGVs bG8=\n", "base64")` `hello` (whitespace skipped): **none
    of them throws** (the cursor decoder of the lab therefore checks the alphabet and
    the round trip). `btoa("hello")` `aGVsbG8=`, `atob("aGVsbG8=")` `hello`;
    `btoa("café € 👍")`: `InvalidCharacterError: Invalid character` (btoa takes a "binary
    string" of code units up to U+00FF); `atob` returns such a string (`"\u00ff\u0000
    \u0080"`: print the char codes, a terminal drops `\u0080`). Whether `atob`/`btoa` are
    "legacy" in the docs: **not read** (say only what ran). `Uint8Array.prototype.toBase64`,
    `.toHex` and `Uint8Array.fromBase64` exist (`typeof` `function`): named, not run.
11. **Numbers in bytes** (4.3.5; `num.mts`, run 1 and run 2 differ only in the
    uninitialised read of fact 12). `os.endianness()` `LE`. `writeUInt32BE(0x12345678,
    0)` and `writeUInt32LE(0x12345678, 4)` gave `12 34 56 78 78 56 34 12`;
    `readUInt32LE(0)` of the BE bytes gave `78563412`. `DataView` default is big endian
    (`getUint32(0)` `12345678`, `getUint32(4, true)` `12345678`: the flag is
    "little endian"). Range errors: `readUInt32BE(5)` on 8 bytes: `RangeError
    [ERR_OUT_OF_RANGE]: The value of "offset" is out of range. It must be >= 0 and <=
    4. Received 5`; on a 3-byte buffer `ERR_BUFFER_OUT_OF_BOUNDS`;
    `writeUInt32BE(2 ** 32)`: `... "value" ... must be >= 0 and <= 4294967295. Received
    4294967296`; `writeUInt16BE(-1)`: `ERR_OUT_OF_RANGE`. `readInt16BE` of `ff ff` -1,
    `readUInt16BE` 65535. `writeBigUInt64BE(2n ** 63n + 5n)` read back as a `bigint`
    `9223372036854775813n`; as `Number` `9223372036854776000` (exactness lost above
    2^53). `writeDoubleBE(0.1)` `3fb999999999999a`. `1250` as u32: BE `000004e2`, LE
    `e2040000`. A `Float64Array([1250, 3750])`: bytes `0000000000889340 00000000004cad40`
    (host order). `Uint16Array([1])` bytes `0100` (little endian on this host).
    `swap16` of `01 02 03 04` `02 01 04 03`. A `Uint8Array` has no `readUInt32LE`
    (`typeof` `undefined`).
12. **`DataView` pitfall** (4.3.5; `num.mts`). `new DataView(p.buffer, 0, 8)` over a
    **pooled** buffer `p` (whose `byteOffset` was 3,968) read 3,226,640,565 and
    3,226,599,494 in the two runs instead of 1: **a `DataView` over `buf.buffer` needs
    `buf.byteOffset` and `buf.length`**; the numbers differ per run (uninitialised pool
    bytes), so the section prints the `byteOffset` and says the value "differs each run".
13. **`concat`, `compare`, `equals`** (4.3.2; `num.mts`, `misc.mts`). `Buffer.concat`
    copies (`ab` + `cd` then `c[0] = 0x5a`: the originals unchanged); with a length
    argument 3 it gave `abc` and with `5` over 2 bytes `61 62 00 00 00` (zero padded);
    `Buffer.compare("ab", "cd")` -1; `a1.equals(Buffer.from("ab"))` `true`;
    `a1 == Buffer.from("ab")` and `===` `false` (identity, not content); `equals`
    accepts a `Uint8Array`; `indexOf("o w")` 4, `includes` `true`; `[...].sort(Buffer.
    compare)`; `JSON.stringify(Buffer.from("hi"))` `{"type":"Buffer","data":[104,105]}`
    against `{"0":104,"1":105}` for a `Uint8Array` (both read back: `Buffer.from(parsed)`
    and `Buffer.from(parsed.data)`); `util.inspect` of 60 bytes prints 50 then `... 10 more
    bytes`. `buf.write("héε")` into 4 bytes wrote 3; `write("€")` into 2 bytes wrote **0**
    (never half a character).
14. **Concat in a loop is quadratic** (4.3.4 or clinic; `cc.mts`, 2 runs). 1 KiB chunks:
    `acc = Buffer.concat([acc, chunk])` each time: **2,000 chunks 284.5 and 299.5 ms**,
    **10,000 chunks 10,162 and 14,336 ms**; collecting chunks in an array and one
    `Buffer.concat`: 1.0 and 0.5 ms (2,000), 2.2 and 4.7 ms (10,000). Equal results.
    The book uses 2,000 and 5,000 (the writer runs 5,000) and says why: each call copies
    everything so far.
15. **Buffers across threads** (4.3.8; `tx.mts` + `w-echo.mts`, identical in both runs).
    A pooled `Buffer.from("hello")` (offset 2,024, slab 65,600): `worker.postMessage(buf)`
    arrived as a **`Uint8Array`, not a `Buffer`** (`constructor.name` `Uint8Array`,
    `Buffer.isBuffer` `false`), `length` 5, `byteOffset` 2024, **`buffer.byteLength` 65600:
    the whole slab was cloned** (every neighbouring buffer's bytes travel too: a
    privacy and size point; the writer states "observed"). The sender's buffer was
    unchanged. Transferring it: `postMessage(buf, [buf.buffer])` threw `DataCloneError:
    Cannot transfer object of unsupported type.` (synchronously; **the 4.2.6 claim is
    confirmed: a pooled Buffer is cloned, never moved; the pool survives**: the next
    `Buffer.from("again")` had offset 2344 in a 65,600-byte slab). `Buffer.alloc(16, 7)`
    with `[own.buffer]`: arrived (`Uint8Array`, length 16, `byteLength` 16, first 7) and
    the sender's `length` and `buffer.byteLength` became **0**. A `Buffer` itself in the
    list: `DataCloneError: Found invalid value in transferList.` An `ArrayBuffer` with
    `[ab]`: arrived as `ArrayBuffer`, sender `byteLength` 0, `detached` `true`. A
    `Uint8Array(4)` without a list: arrived as `Uint8Array`, sender kept `length` 4. A
    `Uint8Array(buffer(100), 10, 5)` posted without a list: the worker's
    `buffer.byteLength` was **100** (the whole `ArrayBuffer`, not 5 bytes). Fix for the
    lab: send an `ArrayBuffer` that is exactly the data (`allocUnsafeSlow`, or
    `buf.buffer.slice(off, off + len)` copy: run: `[5, "hello"]`). `Buffer.from(ab)
    .buffer === ab` `true` (so a transferred frame is re-wrapped without a copy).
16. **Prototype of the lab** (4.3.9 and 4.3.10; scratch `ao43`). Files: `server/src/codec/
    order-frame.mts`, `server/src/codec/cursor.mts`, `server/test/order-frame.test.mts`
    (6 tests), `server/test/cursor.test.mts` (3), `server/test/price-pool-frame.test.mts`
    (3), `server/bin/frame-demo.mts`; changed: `server/src/workers/price-worker.mts`,
    `server/src/workers/price-pool.mts`, `server/test/fixtures/flaky-worker.mts`.
    Unchanged: `server/test/price-pool.test.mts`, `server/bin/price-demo.mts`,
    `server/src/loop-probe.mts`, `package.json`, the lockfile. **`npm test` printed 329
    tests, 329 pass, 0 fail three times (about 12 s; 4.2 ended at 317 = 317 + 12) and
    `npm run typecheck` exit 0** (after fixing one error found by `tsc`: the error
    class constructor must take `options?: ErrorOptions` to pass `cause`; the clinic can
    use it). Wire format and byte counts: header `u32 BE` body length; body `u8
    version | u8 id length | id | 3 ASCII currency | u16 line count | line*`; line `u8
    sku length | sku | u32 quantity | u32 unit price`. An order with id `o1`, `EUR`, no
    lines is `000000090102 6f31 455552 0000` (13 bytes; **the first draft of the test
    expected body length 0x0a and failed: the clinic can use "count the bytes by hand"**).
    One order of one line: **29.7 bytes on average** (11,888,890 bytes for 400,000).
17. **Frame against clone, honest** (4.3.10; `frame-demo.mts`, 2 runs x 2 rounds, 400,000
    orders of one line, batches of 5,000, pool of 4, 4 CPUs, the 4.2 workload). `run`
    (array of arrays cloned): 1,061 / 959 and 1,108 / 992 ms. Encoding the 80 frames on the
    main thread: 182 / 143 and 173 / 142 ms; then `runFrame` of all: 976 / 959 and
    967 / 980 ms. **So the frame path took 1,100 to 1,160 ms against 960 to 1,110 ms
    for the clone path: not faster** (the worker still decodes and the pricer
    dominates; encoding in JavaScript costs the main thread 142 to 182 ms). Sums equal
    (1,620,000,000). Per 5,000-order batch (`size-probe.mts`, 2 runs x 2): JSON 453,891
    bytes (`JSON.stringify` 1.0 ms, `JSON.parse` 2.5 to 2.8 ms) against a frame of 148,590
    bytes (5,000 x 29.7; the probe printed `0 B` because it read `buf.length` **after**
    transferring it: **a free clinic case**) built in **5.2 to 11.2 ms**;
    `structuredClone` 6.0 to 6.7 ms; `postMessage` of the array 2.2 to 2.5 ms against
    **0.01 ms** for the transfer. Reading for the book: a frame is **3 times smaller
    than JSON** and the send is free, but building it in JavaScript is slower than the
    engine's `JSON.stringify`; the frame pays off when the bytes already are bytes (a
    socket, a file) and when you must bound size, not as a speed-up of this pool. The
    book states no "binary is faster" rule (deviation 5).
18. **Other runs** (4.3.2, 4.3.5, 4.3.7; `misc.mts`, identical). `new Buffer(2)` works and
    prints `[DEP0005] DeprecationWarning: Buffer() is deprecated due to security and
    usability issues ...` on stderr (named only). `Buffer.from(JSON...)` round trip
    `hi`. `Blob(["héllo"]).size` 6, `type` `""`, `arrayBuffer().byteLength` 6, `text()`
    `héllo`, `blob.slice(0, 2).text()` `h\ufffd` (a slice splits the é: bytes, not
    characters), `new File(["x"], "a.txt").name` `a.txt`, `typeof File` `function`.
    `crypto.randomBytes(4)` is a `Buffer` of length 4 and `randomUUID().length` 36
    (named, Part 08). `Buffer#readUInt32LE` is not on `Uint8Array`.
    `util.inspect` shows `<Buffer 68 65 ...>`. `for (const b of Buffer.from("ab"))`
    yields 97, 98.
19. **A frame parser by hand** (4.3.7; the lab file's `decodeOrders`, fact 16, shows
    these; the section's toy parser is written for the section and run). Partial
    input: with 5-byte pieces two frames emerged in order and `pendingBytes()` ended 0;
    all bytes but one: one order and `consumed` short of the end; 3 bytes: `consumed` 0.
    A declared body length of `MAX_BODY_BYTES + 1` throws before waiting (over-long); a
    body shorter than its fields or with trailing bytes throws `FrameError` (truncated
    inside a complete frame; "partial" and "truncated" are two states: partial waits,
    truncated rejects). A `Uint8Array` view that starts at offset 7 decodes correctly
    (the wrapper uses `byteOffset`). `createFrameDecoder().push` uses `Buffer.concat`
    per chunk: bounded by the 1 MiB cap, quadratic only inside it (fact 14; the section
    says so).
20. **Cursor** (4.3.10; `cursor.mts`). `encodeCursor({ createdAtMs: 1_766_188_800_000,
    id: "ord_é€" })` is base64url text matching `/^[A-Za-z0-9_-]+$/` and decodes back. Damaged
    inputs rejected (`CursorError`): `""`, `"!!!!"`, the cursor plus `=`, truncated by
    two characters, plus `AAAA`, `"AAAA"`, 600 characters, unknown version byte; because
    `Buffer.from(text, "base64url")` never throws (fact 10) the decoder checks the
    alphabet, the length cap (512), and `bytes.toString("base64url") === text` (the
    canonical check). **A cursor whose id was changed to another well-formed id decodes
    fine** (test 3: "structure is not a signature"; signing is Chapter 8.11, which the
    book may not teach here).
21. **Typecheck and casts** (4.3.10). `Buffer#buffer` has type `ArrayBufferLike`, so
    passing it to `runFrame(frame: ArrayBuffer)` needs `as ArrayBuffer` in the demo and
    tests; the lab does the cast in **one** helper (`frameOf(buf)` in the pool test and
    the demo) and says why (the type includes `SharedArrayBuffer`: 4.2.7); the writer
    may instead make `encodeOrders` return `{ bytes: Buffer; frame: ArrayBuffer }`.
    Decide in 4.3.9 and keep the choice in decisions.md (this plan prefers the helper
    `toFrame(buf: Buffer): ArrayBuffer` exported from `order-frame.mts`: it checks
    `byteOffset === 0 && buf.buffer.byteLength === buf.length` and otherwise copies;
    **not run**: the prototype used casts).

Not verified (the book says "not run" where a section needs the claim): behaviour on
Node.js 26.15.1 or any other version; Windows or macOS; the docs text of `buf.toString`,
`Buffer.concat`, `buffer.constants`, `atob`/`btoa`, `buffer.transcode`, the `allocUnsafe`
warning and `util.TextDecoder` (the pages were fetched but the summariser read only
parts: re-read before quoting); `string_decoder` for encodings other than `utf8`;
`TextDecoder` labels other than utf-8, utf-16le, latin1 and full ICU; resizable
`ArrayBuffer`; `Uint8Array.prototype.toBase64` and `toHex` (exist, not run); big-endian
hosts; whether `alloc` is slower than `allocUnsafe` at a size where the memory is
touched (not measured: the 200 MiB runs were lazy); the cause of the 64 extra bytes in
the pool's `ArrayBuffer`; the effect of `--zero-fill-buffers` (the docs name the flag;
not run); `Buffer.poolSize` changes (assignable per docs: not run); `SharedArrayBuffer`
-backed `Buffer`.

## Sections (14)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.3.01-why-this-matters.md | 1, 2 | 230 |
| 2 | Bytes in JavaScript: `ArrayBuffer`, typed arrays, views and `Buffer` | 4.3.02-arraybuffer-views-buffer.md | 3 | 720 |
| 3 | Text as bytes: encodings, UTF-8 and `TextEncoder`/`TextDecoder` | 4.3.03-encodings-utf8.md | 3 | 580 |
| 4 | Text on the wire: hex, base64 and base64url, and characters split by chunks | 4.3.04-hex-base64-chunks.md | 3 | 520 |
| 5 | Numbers in bytes: endianness, `readUInt32BE` and `DataView` | 4.3.05-numbers-endianness.md | 3 | 480 |
| 6 | Allocation: `alloc`, `allocUnsafe`, the pool, sizes and memory | 4.3.06-allocation-pool-memory.md | 3 | 560 |
| 7 | Binary framing: the length-prefixed frame and partial reads | 4.3.07-length-prefixed-frames.md | 3 | 480 |
| 8 | Buffers across threads: clone, transfer and the pooled `Buffer` | 4.3.08-buffers-across-threads.md | 3 | 400 |
| 9 | Guided lab A: the order frame codec | 4.3.09-lab-order-frame.md | 4 | 440 |
| 10 | Guided lab B: cursors and `runFrame` on the pool | 4.3.10-lab-cursor-run-frame.md | 4 | 520 |
| 11 | Common mistakes and debugging clinic | 4.3.11-common-mistakes.md | 5 | 260 |
| 12 | Exercises (6) | 4.3.12-exercises.md | 6 | 160 |
| 13 | Interview (10) and quiz (9) | 4.3.13-interview-quiz.md | 7, 8 | 380 |
| 14 | Summary, cheat sheet, answer key | 4.3.14-summary-answer-key.md | 9, 10 | 470 |

Total **6,200** prose words (headings count), under the Part plan's 6,400 (deviation 7:
the last two chapters landed at 6,989 and 6,991 after review fixes, so the plan leaves
about 800 words of headroom to the 7,000 cap on purpose; the Part plan's 10% rule still
holds: 6,200 is within 10% of 6,400). Section ceilings are +8% of the target (sum
6,700); writers land on target. Shape as 4.1 and 4.2: eight core sections (2 to 8), two
labs, clinic, exercises, one questions file and one answers file. **If the chapter lands
over 6,900 after the writers return**, trim in this order: 4.3.4's `btoa`/`atob`
paragraph, 4.3.6's memory table, 4.3.3's `TextDecoder` labels. No core section may be
merged away: 4.3.2 to 4.3.8 each teach one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.3/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, **no import of `acme-orders`**), each with a saved `*-output.txt`
(and `-output-run1.txt` where a number varies), a pasted `text` block equal to the saved
file line for line, and a check script mapping every block to a file (4.1 and 4.2
practice). Memory examples run as `env -u NODE_OPTIONS node ...` and say so on the first
output line. Worker examples sit beside their worker file and load it with `new URL("./
w-echo.mts", import.meta.url)`. Examples build their bytes in memory; none writes a
file or opens a port.

1. Why this matters, objectives, prerequisites (230). Scenario: Acme Orders sends the
   finance team's reprice batch to the pool (4.2) and the first version copies four
   hundred thousand arrays of lines; the same service later reads order ids from a
   queue as bytes and prints them as base64 in a URL; a customer named "Zoë" arrives as
   "ZoÃ«" in a CSV and a cursor that ends in `=` breaks a URL. State no number as a
   conclusion. Six questions, each run later: what is a `Buffer` and what is
   under it (4.3.2); how do bytes become text and what is lost (4.3.3, 4.3.4); how
   are numbers laid out in bytes (4.3.5); what does `allocUnsafe` leave in memory and
   where do the bytes live (4.3.6); how do two programs agree where a message ends
   (4.3.7); what happens to a `Buffer` that crosses to a worker (4.3.8). Six
   objectives (explain the layers; choose and name an encoding and handle invalid
   input; read and write integers in a stated byte order; allocate safely and explain
   the pool; write a frame parser that survives partial input; send a frame to a worker
   without copying it). Prerequisites as above. Chapter heading, `::: version` box:
   Node.js 26.14.0 (v26.15.1 current, pin kept: versions.md), TypeScript 6.0.3,
   `@types/node` 26.6.6, tsx 4.23.15 (`npm test` only), Linux x86_64, 4 CPUs;
   **"`Buffer.poolSize` is 65,536 on this version; the docs say it was 8,192 before
   v26.3.0"** (deviation 1: older text on the web is wrong for this version);
   `NODE_OPTIONS` sentence from 4.2.1 in one clause. No terms; no run output.

2. Bytes in JavaScript: `ArrayBuffer`, typed arrays, views and `Buffer` (720). Motivation: a
   file, a socket and a database driver hand back bytes; a string cannot hold them (fact
   8: invalid bytes do not survive); 4.2 already moved an `ArrayBuffer` and said "raw
   bytes, Chapter 4.3". Intuition: a warehouse floor (`ArrayBuffer`: the floor, fixed
   size, no labels) with painted rectangles (views: this stretch is 8-bit numbers, that
   stretch is 64-bit decimals) and a clerk who also knows text and counts (`Buffer`).
   Defines **`ArrayBuffer`** (a fixed-length block of raw bytes; it has `byteLength` and
   `slice` and no way to read an element by itself; can be detached 4.2.6), **typed array**
   (`Uint8Array`, `Int32Array`, `Float64Array`: a fixed-length array-like **view** that
   reads elements of one numeric type from an `ArrayBuffer`, with `buffer`, `byteOffset`,
   `byteLength`, `length`, `BYTES_PER_ELEMENT`; `Float64Array` is defined here, as 4.2.10
   promised), **view** (an object that reads or writes a region of an `ArrayBuffer`
   without owning it: typed arrays and `DataView`) and **`Buffer`** (Node's
   subclass of `Uint8Array`, with encodings, number readers and the allocation pool;
   `Uint8Array` is "Node's byte type", and the Web APIs and `postMessage` use
   `Uint8Array`). Runs: `examples/4.3/views.mts` (facts 1, 13): one `ArrayBuffer` of 8 bytes,
   a `Uint8Array`, an `Int32Array` (host order; the multiple-of-4 `RangeError`s), a
   `Buffer.from(ab)` that shares and a `Buffer.from(string)` that copies, `subarray`
   shares and `Uint8Array#slice` copies (**and the legacy `Buffer#slice` shares: the
   trap for readers who know `Array#slice`**), `concat` copies, `equals`/`compare`
   against `===`, the `JSON.stringify` shapes, `Buffer.isBuffer(new Uint8Array(1))`
   `false`, a `util.inspect` line. What-ifs: `Buffer.from(u8)` copies but
   `Buffer.from(u8.buffer, u8.byteOffset, u8.length)` shares (fact 1); wrap on 256 and
   clamping (one line each). Common mistake: assuming `slice` copies (the symptom is a
   later write changing an earlier one). Trade-off: share to avoid copies, copy to
   avoid aliasing; a `Uint8Array`-typed API accepts a `Buffer`, never the reverse.
   Performance: a view costs nothing, a copy costs the bytes. Security: a shared view
   lets a callee see and change the rest of the block (forward to 4.3.6 and 4.3.8).
   Testing: assert `buffer === ab` identity for sharing. `::: version`: `Buffer#slice` is
   legacy per the docs read (say so; no warning observed). Terms: `ArrayBuffer`, `Buffer`,
   `typed array`, `Uint8Array`, `view`. Cross-references: `structuredClone` 1.3.6,
   detached 4.2.6, iterables 1.5.

3. Text as bytes: encodings, UTF-8 and `TextEncoder`/`TextDecoder` (580). Motivation: bytes
   mean nothing without a rule; the same four bytes are "café" in one rule and "cafÃ©"
   in another (mojibake, defined here); 1.4.6 counted UTF-16 units and showed
   `TextEncoder` once. Intuition: a code book. Defines **encoding** (the rule that maps
   characters to bytes and back: `utf8` one to four bytes per code point, ASCII
   compatible; `utf16le` two or four bytes, the form a JavaScript string uses inside;
   `latin1` one byte for U+0000 to U+00FF and **low byte only** above (lossy); `ascii`),
   **`TextEncoder`** (the WHATWG global; always UTF-8; `encode` returns a `Uint8Array`;
   `encodeInto` fills a buffer you provide and returns `{ read, written }`),
   **`TextDecoder`** (the WHATWG global; `utf-8` by default; `fatal` throws
   `ERR_ENCODING_INVALID_ENCODED_DATA`; strips a BOM unless `ignoreBOM`; `stream: true`
   keeps a half character: 4.3.4), **mojibake** (text decoded with the wrong
   encoding: "Ã©" for "é"; the Japanese loanword is not needed) and **replacement
   character** only by reference to 1.4.6 (U+FFFD, not a new row). Runs:
   `examples/4.3/encodings.mts` (facts 7, 8): the text of fact 7 in `utf8`, `utf16le`,
   `latin1` and `ascii` (byte counts 14, 18, 9, 9 and the hex), `length` 9 against
   `byteLength` 14 (the three counts: units, code points, bytes: 1.4.6's table
   extended), `ascii` against `latin1` decode of `e9`, invalid bytes become U+FFFD and
   **do not round trip**, `fatal: true` error, BOM behaviour, `isUtf8`, `transcode` (one
   line), the wrong-decoding mojibake demo (UTF-8 bytes of "café" read as latin1:
   `cafÃ©`, **run it**). What-if: `latin1` for a string with "€" silently loses data
   (fact 7); `Buffer.byteLength` against `string.length` for a `Content-Length`-style
   limit (forward 4.7). Common mistake: using `.length` to size a byte limit; using
   `latin1`/`binary` "to be safe" for text. Trade-off: UTF-8 for text on the wire and
   on disk (compact for ASCII, no byte-order problem); UTF-16 only where a protocol says;
   `TextDecoder` (global, works in browsers: 3.7, Part 02) against `buf.toString` (Node
   only, no `fatal`: say so). Security: lossy decoding turns two different byte strings
   into the same text (validation must happen on the form that is used: forward
   Chapter 8.2, one sentence). Testing: non-ASCII fixtures ("café €") in every test.
   Terms: `encoding`, `TextEncoder`, `TextDecoder`, `mojibake`. Cross-references: UTF-16,
   code points, U+FFFD 1.4.6.

4. Text on the wire: hex, base64 and base64url, and characters split by chunks (520).
   Motivation: bytes must travel through text (URLs, JSON, logs); and bytes arrive in
   pieces that do not respect characters. Intuition: shipping a statue in numbered
   crates. Defines **`hex`** (two lowercase digits per byte; decoding stops at the first
   invalid pair: fact 10), **`base64`** (three bytes into four characters from
   `A-Za-z0-9+/`, padded with `=`), **`base64url`** (the URL- and filename-safe
   alphabet `-` and `_`, no padding: for tokens and cursors), and **`StringDecoder`**
   (`node:string_decoder`: holds a trailing incomplete character between `write`
   calls; `end()` flushes). Runs: `examples/4.3/base64.mts` (fact 10: the bytes
   `fb ff fe 01` in three forms; padding lengths 0, 1, 2; either alphabet accepted on
   decode; **none of the decoders throws on garbage**: `"zz12"` gives empty, `"!!!!"`
   length 0; `btoa`/`atob` and the `InvalidCharacterError` for text above U+00FF, with the
   char codes printed; the three `Uint8Array` base64/hex methods named, not run);
   `examples/4.3/split-chars.mts` (fact 9): the euro sign cut after one byte:
   `toString` per chunk, `StringDecoder`, `TextDecoder` with `stream: true`, and
   `concat` first; the thumbs up cut 1/1/2; the 3,000-byte text decoded naively in
   4-byte pieces: length 1750 and 1250 U+FFFD (deterministic). Streams are Chapter 4.4:
   this example uses an array of buffers as the "chunks" and says a socket or a file
   delivers them. What-if: `end()` with a half character left gives U+FFFD. Common
   mistake: `data += chunk` in a `'data'` handler (the string conversion of each chunk);
   accumulating with `Buffer.concat` inside the loop (quadratic: fact 14, run
   `examples/4.3/concat-cost.mts` with 5,000 chunks, collect-then-concat once).
   Trade-off: base64 is 4/3 the size (33%: fact 10 numbers: 3 bytes to 4); hex is
   2x; base64url avoids URL escaping; none of them is encryption (Part 08: one clause).
   Performance: decoding per chunk is cheap, concatenating per chunk is not. Security: a
   base64url string is **not** a secret and not signed; "decoded fine" is not
   "authentic" (forward 4.3.10, Chapter 8.11). Testing: split a fixture at every byte
   offset (a loop of 14 offsets) and assert one result. Terms: `base64` and
   `base64url` (one row: "base64 / base64url"), `hex` in the `encoding` row (no
   separate row), `StringDecoder`. `::: version`: `base64url` added v15.7.0 and
   v14.18.0 (docs read).

5. Numbers in bytes: endianness, `readUInt32BE` and `DataView` (480). Motivation: a
   protocol field is "a 32-bit length"; which of its four bytes comes first? Intuition:
   writing "1250" as 12-50 or 50-12: both are consistent, and both ends must agree.
   Defines **byte order (endianness)** (big endian: most significant byte first,
   network order; little endian: least significant first; this host is little endian,
   `os.endianness()` `LE`: `node:os` is Chapter 4.5, one clause), **`readUInt32BE`**
   family (`readUInt8/16/32`, `readInt*`, `readBigUInt64*`, `readDoubleBE`, and the
   `write*` twins: they take an offset, return the next offset for `write*`, and throw
   `ERR_OUT_OF_RANGE` instead of wrapping: fact 11) and **`DataView`** (a view with
   `getUint32(offset, littleEndian)`: **big endian unless you pass `true`**: it does
   not depend on the host, which typed arrays do). Runs: `examples/4.3/endian.mts`
   (facts 11, 12): 0x12345678 as BE and LE bytes; read back crossed; `DataView` both ways;
   the `1250` bytes `000004e2` and `e2040000`; a `Uint16Array([1])` showing the host
   order, so typed arrays are **not** a portable wire format; range errors; `BigInt`
   above 2^53; the pooled-`DataView` pitfall (print `byteOffset`, say the number differs
   each run). What-if: signed against unsigned of `ff ff`. Common mistake: `new
   DataView(buf.buffer)` (ignores `byteOffset` and `length`); mixing BE and LE
   between writer and reader (the symptom: a length of 3,892,314,112 instead of 232).
   Trade-off: network byte order (big endian) is the convention of most protocols; the
   host order is fast but unportable. Security: **always validate a length read from
   the wire against a maximum before allocating** (forward 4.3.7). Testing: a hex
   fixture of the expected bytes (the lab's first test). Terms: `byte order
   (endianness)`, `DataView` (inside the `view` row's neighbour; its own short row),
   `readUInt32BE` inside the byte-order row.

6. Allocation: `alloc`, `allocUnsafe`, the pool, sizes and memory (560). Motivation: where
   do new bytes come from, and what is in them? Intuition: a notebook with some pages
   already torn out of a bigger pad; `alloc` hands a clean notebook, `allocUnsafe` a
   used one. Defines **zero-fill** (writing zeros into new memory), **`Buffer.alloc`
   versus `allocUnsafe`** (`alloc(size[, fill])` zero-filled and never pooled;
   `allocUnsafe(size)` not zero-filled and pooled below half the pool size; `allocUnsafeSlow`
   not pooled; use `allocUnsafe` only when every byte is overwritten before use) and
   **Buffer pool** (a preallocated slab, `Buffer.poolSize` bytes, that small
   `allocUnsafe`, `from(array)`, `from(string)` and `concat` results are cut from, so
   many small buffers share one `ArrayBuffer`; their `byteOffset` is not 0). Runs:
   `examples/4.3/pool.mts` (facts 2, 3): `poolSize` 65536, offsets and
   `buffer.byteLength` of five allocations, the `poolSize >>> 1` threshold, `alloc`
   own, `allocUnsafeSlow` own; `examples/4.3/stale.mts` (fact 4): counts of non-zero
   bytes, `allocUnsafe` against `alloc` (**counts only**; the run says the number
   varies per run); `examples/4.3/memory.mts` (facts 5, 6: `env -u NODE_OPTIONS`):
   `process.memoryUsage()` after a 200 MiB `alloc` (`external` and `arrayBuffers`
   +200, `rss` and `heapUsed` flat: "the bytes live outside the V8 heap and Linux maps
   them lazily"), `MAX_LENGTH` and `MAX_STRING_LENGTH`, an 8 GiB `alloc` that succeeded
   (length only), the `toString` of a large buffer making a string of the same size.
   Pool retention: one byte of a slab keeps 65,600 bytes (fact 3). What-if: `alloc` with
   a string fill. Common mistake: `allocUnsafe` for a buffer that is only partly
   written (stale memory leaks into the output); a long-lived small `subarray` of a
   pooled buffer retaining the slab; assuming `alloc` is cheap at any size (**not**
   measured: say so; the 200 MiB runs were lazy). Trade-off: `alloc` by default;
   `allocUnsafe` for hot paths where the profile says so and every byte is written
   (the lab's `encodeOrders` does this with `allocUnsafeSlow`, 4.3.9). Performance:
   pooling avoids many small `ArrayBuffer` allocations (the docs say this; **not
   measured here**). Security: the stale bytes are the reason the name says "unsafe";
   `--zero-fill-buffers` exists (docs name it; not run). `::: version`: `Buffer.poolSize`
   65,536 since v26.3.0 (docs read); the observed slab of 65,600 bytes. Terms: `zero-fill`,
   `Buffer.alloc versus allocUnsafe`, `Buffer pool`. Cross-references: heap 1.9.2,
   `--max-old-space-size` 4.11, `process.memoryUsage` fields 4.10 (named).

7. Binary framing: the length-prefixed frame and partial reads (480). Motivation: a byte
   stream has no message boundaries (the problem that 4.4 and 4.7 meet again): two
   writes can arrive as one read and one write as two. Intuition: a parcel with its weight
   written on the outside. Defines **length-prefixed frame** (a message preceded by a
   fixed-size field that says how many bytes follow; the reader needs the header, then
   exactly that many bytes) and, inside the definition, "partial" (not enough bytes
   yet: wait), "truncated" (the frame is complete but its fields do not fit: reject)
   and "over-long" (the declared length exceeds the maximum: reject before waiting;
   fact 19). Runs: `examples/4.3/frame-toy.mts` (the section's own toy parser, 25 lines,
   one `u16 BE` length and a UTF-8 text body; **not** the lab codec, so the lab is not
   pre-empted): frames fed whole, in pieces of 1 byte, and glued in one read; the
   parser returns the frames and the unconsumed bytes. What-ifs: a length of `0xffffffff`
   (rejected, not allocated: memory exhaustion by header); a delimiter-based
   alternative (newline: NDJSON is Chapter 4.4's; a delimiter must not occur in the
   data, a length can carry any bytes). Common mistake: assuming one `read` equals one
   message; trusting the declared length. Trade-off: length prefix (binary safe, needs
   a cap) against delimiter (text, needs escaping) against fixed size (simple,
   wasteful); TCP and HTTP/1.1 chunking use different rules (HTTP is Chapter 4.7: one
   clause). Security: cap the length; bound the buffered bytes; stop on the first
   malformed frame (a malformed length cannot be re-synchronised). Testing: split every
   frame at every byte offset (the lab's test). Terms: `length-prefixed frame`.

8. Buffers across threads: clone, transfer and the pooled `Buffer` (400). Motivation: 4.2.6
   stated from the docs that a pooled `Buffer` is cloned, never moved, and marked
   it "not run"; this section runs it, and a pool of workers is the place the answer
   matters. Intuition: you cannot hand over one page of a notebook you share with others
   (the slab). Uses (no new row): `ArrayBuffer`, detached, transfer list (4.2.6).
   Runs: `examples/4.3/thread-buffers.mts` + `w-echo.mts` (fact 15): a pooled `Buffer`
   posted without a list (arrives as a **`Uint8Array`**, `byteOffset` 2024, the **whole
   65,600-byte slab cloned**: print `buffer.byteLength`), the same with `[buf.buffer]`
   (`DataCloneError: Cannot transfer object of unsupported type.`, the pool intact
   afterwards), a `Buffer.alloc` buffer with `[own.buffer]` (arrives, sender length 0), a
   `Buffer` in the list (`Found invalid value in transferList.`), a view of a bigger
   `ArrayBuffer` (worker sees all 100 bytes), and the fix: `allocUnsafeSlow` or a copy
   with `buf.buffer.slice(byteOffset, byteOffset + length)`; the worker re-wraps with
   `Buffer.from(ab)` (shares, no copy). Common mistake: transferring `buf.buffer` of a
   small `Buffer` (the throw) or of a big one that is a window into a bigger buffer (the
   caller loses all of it); reading `buf.length` after a transfer (0); expecting `Buffer`
   methods on what arrives. Trade-off: copy small, transfer big and exact (4.2.6);
   shared memory (4.2.7) for both sides to keep it. Security: **a cloned view carries
   the whole `ArrayBuffer`**: unrelated bytes travel to the worker (fact 15); send exact
   copies. Testing: assert `byteLength === 0` after the transfer and `.detached`. One
   `::: version` clause: observed on 26.14.0. The 4.2.6 sentence is now run (the
   decisions log notes that 4.2.6 may now cite this section; **4.2 is closed and not
   edited**: the claim there was correct).

9. Guided lab A: the order frame codec (440). Files (fact 16): create
   `server/src/codec/order-frame.mts` and `server/test/order-frame.test.mts` (6 tests).
   Step 1 the byte layout in a table (a comparison: field, size, notes) and the
   constants (`FRAME_VERSION`, `HEADER_BYTES`, `MAX_BODY_BYTES` 1 MiB). Step 2
   `encodeOrders`: size first with `Buffer.byteLength`, one `Buffer.allocUnsafeSlow`
   (every byte written; own `ArrayBuffer`, `byteOffset` 0), `write*` returning offsets.
   Step 3 `decodeOrders` returning `{ orders, consumed }`: a `Buffer` view over the
   caller's `Uint8Array` (`byteOffset`), loop while a header fits, reject over-long,
   `break` on partial, `readBody` with a `need()` guard (`FrameError`) and a
   trailing-bytes check. Step 4 `createFrameDecoder` (`push`, `pendingBytes`; the
   copy of the leftover; the quadratic note: bounded by 1 MiB). Step 5 the six tests:
   the exact bytes of an empty order (fact 16, hex `000000090102...`: write the hex by
   hand first), round trip with non-ASCII id and sku, **partial waits** (pieces of 5
   and a missing last byte), truncated (declared shorter) and trailing bytes reject,
   **over-long** and out-of-range numbers reject (`RangeError` from `write*`), a view
   that does not start at offset 0. Tests are synchronous and deterministic: no timers,
   no files, no ports. Checkpoint: `npm test` **323** (317 + 6), `npm run typecheck`
   exit 0. What-if: change the frame to little endian and watch the byte test fail
   first. Pitfalls: `unitPriceMinor` above 2^32 - 1 (a `RangeError`, an exercise raises
   it to u64 with `BigInt`), ids longer than 255 bytes, `sku()` brand (1.10.8: decode
   calls `sku(text)`, whose own check may throw `ValidationError`: the frame decoder
   lets it escape; say so). CRC and compression are not used (Part plan). Saved:
   `examples/4.3/probe-lab-a.sh` runs `node --test` on the file twice and `npm test`
   once; counts printed.

10. Guided lab B: cursors and `runFrame` on the pool (520). Files (fact 16, 17): create
    `server/src/codec/cursor.mts`, `server/test/cursor.test.mts` (3),
    `server/test/price-pool-frame.test.mts` (3), `server/bin/frame-demo.mts`; change
    `price-worker.mts` (accept `PriceRequest | FrameRequest`), `price-pool.mts` (add
    `runFrame`, a `try`/`catch` around `postMessage` so a `DataCloneError` rejects one job
    and frees the slot: **a throw in `dispatch` called from a message handler would
    otherwise crash the main thread**, the 4.2.12-style lesson), `flaky-worker.mts` (a
    `frame` branch). **Everything 4.2 shipped stays valid**: `PriceRequest`, `run`,
    `PricePool` keep their shapes (`runFrame` is added), `price-pool.test.mts`'s seven
    tests and `price-demo.mts` are not edited (new tests go in a new file), the saved
    4.2 outputs are not regenerated; the 4.2.10 listing is the earlier version of the
    pool (the section says so in one sentence). Step 1 the cursor layout (`u8 version |
    u64 BE createdAt | u8 id length | id`) and `encodeCursor`; Step 2 `decodeCursor`
    with the four checks in order (alphabet and length cap; canonical round trip;
    version and lengths; UTF-8 with `fatal: true`) and **why** (fact 10: `Buffer.from(text,
    "base64url")` never throws; fact 20); the `CursorError` class with `options?:
    ErrorOptions` (the one compiler error of the prototype: show it if the writer hits
    it again). Step 3 the three cursor tests (round trip and alphabet; damaged ones
    rejected; **a forged but well-formed cursor passes**: "structure is not a signature",
    Chapter 8.11). Step 4 worker and pool: the worker decodes the frame with
    `decodeOrders(new Uint8Array(request.frame))` (the `Buffer` wrapper is inside the
    codec), pricing as before; `runFrame` guards (`closed`, no workers, `frame.detached`
    rejects `TypeError`) and the transfer list `[job.frame]`; document "the pool takes
    the frame: do not touch it after the call" (4.2.6); the cast problem and the
    one-helper choice (fact 21). Step 5 the three pool tests: `runFrame` equals `run`
    and the frame is detached (`byteLength` 0, `detached` true) and the buffer was
    exactly sized (`byteOffset` 0 and `buffer.byteLength === length`); a **pooled** buffer
    is refused with "could not be sent" while the pool keeps working and a detached
    frame is refused; a damaged frame rejects one job (`FrameError` by name) and a
    crash is replaced (the `until` polling of 4.2.10, bounded at 200 x 10 ms, no fixed
    sleep). Step 6 `frame-demo.mts` (fact 17): run it twice and **report the honest
    result: not faster** (1,100 to 1,160 ms against 960 to 1,110 ms; encoding 142 to 182
    ms on the main thread), plus the sizes (JSON 453,891 B against 148,590 B per
    5,000 orders) and the transfer cost (0.01 ms against 2.2 ms to clone). Checkpoints:
    after step 3 `npm test` **326**; after step 5 **329** (323 + 3 + 3), typecheck exit
    0, three runs identical, the pool tests stable. How the tests avoid timing flakiness:
    none asserts a duration; the only wait is the bounded `until` poll for the
    replacement worker; every pool is closed in `finally`; `{ timeout: 30_000 }` per
    test as in 4.2.10; no test allocates beyond a few kilobytes and none depends on
    `NODE_OPTIONS`. Pitfalls: `Buffer#buffer` is `ArrayBufferLike` (fact 21); the worker
    sees an `ArrayBuffer`, not a `Buffer` (fact 15); the queue still holds a frame
    un-detached until dispatch (the caller's buffer stays valid while the job waits:
    say it, test it only if the writer runs it). Saved: `probe-lab-b.sh` (counts, the
    demo twice).

11. Common mistakes and debugging clinic (260). Four cases, each: broken code, symptom,
    diagnosis with a real run, fix: (a) `"€"` shows as three `�` after a `'data'`-style
    per-chunk `toString` (fact 9; `StringDecoder`); (b) `Buffer.concat` inside a
    loop: 5,000 chunks take seconds (fact 14; collect, then one `concat`); (c) a length
    read as 3,892,314,112 because the writer is little endian (fact 11; read the hex,
    compare with the spec); (d) a transfer that "lost" the buffer: reading `.length` after
    `postMessage` (the `0 B` in the size probe, fact 17) or the `DataCloneError` for a
    pooled buffer (fact 15). Optional fifth if words allow: a `DataView` without
    `byteOffset` (fact 12). Every case run into `examples/4.3/clinic/` with saved
    output. No new terms.

12. Exercises (160). Six, three tiers, each with a check: guided (1: write and read a
    `u16` field in both orders and print the hex; 2: decode a base64url string and
    explain why a changed character gives different bytes), independent (3: add a
    `u8` flags field to the frame and extend the tests; 4: `StringDecoder`/
    `TextDecoder` a text split at every offset and assert the same string), challenge
    (5: raise `unitPriceMinor` to u64 with `BigInt` and keep the tests; 6: add a
    32-bit checksum field (a sum of bytes, **not** a CRC library; Part 08 owns hashes)
    and reject a flipped bit, noting what it does and does not protect). Solutions in
    the Answer Key (4.3.14). Files in `examples/4.3/exercises/` and
    `examples/4.3/solutions/` with saved outputs. No exercise needs more than a few
    kilobytes.

13. Interview (10) and quiz (9) (380). Questions only (as 4.2.14): interview, one
    follow-up each: (1) `Buffer` against `Uint8Array` against `ArrayBuffer`; (2)
    `slice`/`subarray` copy or share; (3) `alloc` against `allocUnsafe` and the pool;
    (4) why a per-chunk `toString` corrupts UTF-8 and the fixes; (5) base64 against
    base64url against hex (size, alphabet, padding); (6) endianness and which a protocol
    uses; (7) how to frame messages on a byte stream and what you cap; (8) what
    happens to a `Buffer` posted to a worker and how to send one cheaply; (9) "is binary
    faster than JSON?" (the honest answer from fact 17); (10) why `Buffer.from(text,
    "base64url")` is not validation. Quiz 9 (answers in 4.3.14 only): code-reading and
    number questions with a stated byte layout, one `Buffer.byteLength` against
    `length`, one pool `byteOffset` question, one detached-buffer question. `::: interview`
    marks the points interviewers probe.

14. Summary, cheat sheet, answer key (470). Summary paragraph (what the chapter
    taught), one-page cheat sheet as a code block (layers, copy against share table,
    encodings with sizes, byte-order rule, allocation rules, frame rules, transfer
    rules), further reading with each URL marked fetched or not fetched, then the Answer
    Key: quiz answers with sections, the six exercise solutions (code in files, key
    shows the commands and the saved results), interview notes. Further reading
    (official docs and primary sources only): nodejs.org `buffer`, `string_decoder`,
    `util` (`TextDecoder`), `worker_threads`, `os` (all fetched 2026-12-20 except
    where Docs says otherwise); WHATWG Encoding Standard (`https://encoding.spec.whatwg.org/`:
    **not fetched**); RFC 4648 (base64 and base64url: **not fetched**); ECMAScript
    `ArrayBuffer`/`DataView` text (tc39.es/ecma262: **not fetched**). Glossary rows
    are written by each section's session, not here.

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.3): `Buffer`; `Uint8Array`
(as Node's byte type); `ArrayBuffer`; typed array; view (4.3.2); encoding (`utf8`,
`utf16le`, `latin1`, `hex`, `base64`, `base64url`) (4.3.3, 4.3.4); `TextEncoder`;
`TextDecoder` (4.3.3); `StringDecoder` (4.3.4); byte order (endianness); `readUInt32BE`
(4.3.5); length-prefixed frame (binary protocol) (4.3.7); `Buffer.alloc` versus
`allocUnsafe`; the Buffer pool; zero-fill (4.3.6).

Term amendments to the Part plan table (taught here and nowhere else in Part 04;
recorded in decisions.md): `mojibake` (4.3.3), `DataView` (4.3.5), `base64` / `base64url`
as its own row (4.3.4: the Part plan lists them inside the encoding row; a row each of
the two alphabets would be too fine, one row covers both), and `opaque cursor` (4.3.10:
"a token a client sends back without reading its content; here base64url text over a few
bytes; pagination design is Chapter 7.2"). Explained inside the rows above, not rows of
their own: `Float64Array` and the other typed array names (4.3.2), `byteLength`,
`byteOffset`, `subarray`, `Buffer.poolSize`, `allocUnsafeSlow`, `FrameError`,
`CursorError`, `partial`/`truncated`/`over-long` frame. Named only, never defined
(their owner is later): streams (4.4), `fs` (4.5), `node:os` (`endianness`: one
clause with "Chapter 4.5"), sockets and `Content-Length` (4.7), `node:crypto`,
`randomBytes`, signing, HMAC, CRC (Part 08), `Blob` and `File` (a run in 4.3.4 or 4.3.2
may print one line; no row), pagination (Chapter 7.2).

Existing glossary rows relied on (checked 2026-12-20, `course/glossary.md`):
`UTF-16 code unit, code point, grapheme cluster` 1.4.6 (the row mentions
`TextEncoder` and the U+FFFD rule: 4.3.3 extends, does not redefine), `structuredClone`
1.3.6, `transfer list` 4.2.6, `postMessage` 4.2.5, `Worker`, `worker pool` 4.2.9,
`SharedArrayBuffer` 4.2.7, `libuv thread pool` 4.2.3, `blocking the event loop` 1.6.2,
`event loop delay` 4.1.8. No existing row for Buffer, ArrayBuffer, typed array, view,
encoding, `TextEncoder`, `StringDecoder`, endianness, `DataView`, `mojibake`, frame,
zero-fill, pool, cursor (grep on 2026-12-20: the only hits were the 1.4.6 row, the
`serialization in RSC` row that names "typed arrays" in passing, the Server Actions
encryption key row that names base64, and `Web Streams`).

Glossary rows to add (one per owned term, sorted, in the section that defines it):
`ArrayBuffer`, `Buffer`, `typed array`, `Uint8Array (Node's byte type)`, `view`
(4.3.2); `encoding`, `mojibake`, `TextDecoder`, `TextEncoder` (4.3.3); `base64 /
base64url`, `StringDecoder` (4.3.4); `byte order (endianness)`, `DataView` (4.3.5);
`Buffer pool`, `Buffer.alloc versus allocUnsafe`, `zero-fill` (4.3.6); `length-prefixed
frame` (4.3.7); `opaque cursor` (4.3.10). **17 rows.** Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): UTF-16, code points, U+FFFD 1.4.6;
`structuredClone` 1.3.6; iterables 1.5; `postMessage`, transfer list, detached 4.2.5 and
4.2.6; `SharedArrayBuffer` 4.2.7; worker pool 4.2.9 to 4.2.11; loop probe 4.1.11;
the `server/` package 4.1.10; `node:test` 1.1.7; errors and `cause` 1.7.2, 1.7.3; branded
ids 1.10.8; heap and GC 1.9.2. Forward references only (one plain sentence, "Chapter"):
4.4, 4.5, 4.7, 4.10, 4.11, 7.2, 8.2, 8.11 (check the titles of 7.2 "REST Resource Design,
Pagination & Filtering", 8.2 "Injection & Input Handling" and 8.11 "Secrets, Cryptography
Basics & Data Protection" in the progress table).

## Lab

Part plan row 4.3 is followed, with the recorded deviations below. `acme-orders` after
4.3 (no new dependency; `package-lock.json` and `package.json` unchanged because the test
glob already includes `server` and `typecheck` already runs `tsc -p server`; nothing
under `web/` or `web-next/` changes; `README.md` unchanged):

Lab A (4.3.9): creates `server/src/codec/order-frame.mts`,
`server/test/order-frame.test.mts` (6 tests). Test count after: **323** (317 + 6).

Lab B (4.3.10): creates `server/src/codec/cursor.mts`, `server/test/cursor.test.mts`
(3), `server/test/price-pool-frame.test.mts` (3), `server/bin/frame-demo.mts`; changes
`server/src/workers/price-worker.mts`, `server/src/workers/price-pool.mts`,
`server/test/fixtures/flaky-worker.mts`. Test count after the cursor tests **326**, after
the pool tests **329** (the prototype ran 329 of 329 three times, 12 s, typecheck exit
0, fact 16). The test count in the Part plan's formula (306 + the chapter's tests) is
superseded by the real baseline: 317 after 4.2, so 329 after 4.3.

Must already exist: `acme-orders/src/index.mts` exporting `sku`, `createPricer`,
`PricedLine`, `PricingPolicy` (inspected 2026-12-20: `PricedLine` is
`{ sku, quantity, unitPriceMinor }`), `server/src/workers/price-pool.mts` with
`createPricePool`, `run`, `stats`, `close`, `maxRestarts`, `workerUrl`, the seven tests
of `price-pool.test.mts`, `server/bin/price-demo.mts`, `server/src/loop-probe.mts`.
All true.

Examples (`examples/4.3/`, none imports `acme-orders`; each with saved `*-output.txt`
and `-output-run1.txt` where a number varies): `views.mts`, `encodings.mts`,
`base64.mts`, `split-chars.mts`, `concat-cost.mts`, `endian.mts`, `pool.mts`,
`stale.mts`, `memory.mts` (run with `env -u NODE_OPTIONS`), `frame-toy.mts`,
`thread-buffers.mts` + `w-echo.mts`, `clinic/`, `exercises/`, `solutions/`, and one
`probe-*.sh` per section that runs its examples twice and saves both outputs (4.1 and
4.2 practice). Probes that need a fixed port: none. Ports reserved but unused: **3621 to
3624** (4.1 used 3601 to 3610, 4.2 reserved 3611 to 3614). Every script is run under
`timeout`.

### Deviations from the Part plan (record in decisions.md)

1. **`Buffer.poolSize` is 65,536, not 8,192.** The task for this plan and most text on
   the web say 8 KiB. Observed and in the docs (v26.15.1 page: the default was raised in
   v26.3.0): the chapter says 65,536 and flags it with `::: version`; the pooled
   `ArrayBuffer` measured 65,600 bytes (cause not investigated).
2. **Test baseline 317, not 306.** After 4.3: 329. Recorded as in 4.2.
3. **`price-pool.mts`, `price-worker.mts` and `flaky-worker.mts` change** (Part plan
   row: "changes `price-pool.mts` to accept frames"; `price-worker.mts` and the fixture
   are added to the list, as decisions.md "Chapter 4.2 review fixes" point 10 asked).
   `run`, `PriceRequest`, the seven 4.2 tests and `price-demo.mts` are untouched; new
   tests live in `price-pool-frame.test.mts` so the 4.2 probe scripts (which read
   `price-pool.test.mts`) stay valid. The 4.2.10 listings show the earlier pool: the
   lab says so.
4. **`node:crypto` is used once at most, to name `randomBytes` and `randomUUID`**
   (a `Buffer` and a string; fact 18), as the Part plan's accepted gaps allow; no
   hashing or signing; checksums in exercise 6 are a plain sum.
5. **"Binary is faster" is not claimed** (fact 17): the frame path was not faster than
   the clone path for this workload; the book reports the measured sizes and costs and
   the one honest benefit (size, a free send, binary sources). Observed contradictions
   of folk rules are printed, as in 4.2.
6. **The stale-memory demonstration prints counts, not bytes** (fact 4): saved output
   must not contain an uninitialised dump (not reproducible, and a dump might hold
   data of the host process).
7. **Budget 6,200 words, under the Part plan's 6,400**, to leave room for review
   fixes (last two chapters 6,989 and 6,991). Fourteen sections; 4.3.9 and 4.3.10 are
   two labs (frame codec; cursor and pool), not three, so the cursor and `runFrame`
   share a section.
8. **`os.endianness()` appears once** with "Chapter 4.5" (like `availableParallelism`
   in 4.2: deviation 3 there).
9. **`Blob`, `File`, `buffer.transcode`, `isUtf8`, `isAscii`** appear in at most one
   line each (the Part plan's list names none of them): they came up in probes and a
   reader will meet them; no rows.

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 14 sections (see table); mapping as 4.1 and 4.2 (two labs, clinic,
  exercises, one questions file, one answers file).
- Wire format of the order frame and the cursor (see facts 16 and 20); `MAX_BODY_BYTES`
  1 MiB; the decoder returns `{ orders, consumed }`; a `createFrameDecoder` keeps the
  rest; errors `FrameError` and `CursorError`; no CRC.
- `runFrame(frame: ArrayBuffer)` beside `run`; the pool takes the frame (transferred);
  a `DataCloneError` at `postMessage` rejects the one job and keeps the worker.
- `price-pool.test.mts` is not edited; new pool tests go in `price-pool-frame.test.mts`.
- Tests assert shapes (counts, bytes, rejection names), never a duration; the only wait
  is a bounded poll of `stats()`.
- Memory examples run with `env -u NODE_OPTIONS`; no test allocates more than a few
  kilobytes.
- Test counts: 323 after 4.3.9, 326 and 329 after 4.3.10.

## Versions

Rows of course/versions.md the `::: version` box uses (4.3.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6,
tsx 4.23.15 (`npm test` only). New values taken from runs and the docs, to be added by
the 4.3.1 writer as a "Runtime facts checked locally (Chapter 4.3, 2026-12-20, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it:
`Buffer.poolSize` 65536 (`node -p "Buffer.poolSize"`) and the docs history (changed from
8192 in v26.3.0, `https://nodejs.org/api/buffer.html`, page v26.15.1); `buffer.constants.
MAX_LENGTH` 9007199254740991 and `MAX_STRING_LENGTH` 536870888 (`node -p
"require('buffer').constants"`); `base64url` added v15.7.0 and v14.18.0 (docs); `Blob`
history (not needed); `process.versions.v8` is unchanged and not needed. No new tool is
installed.

Version-sensitive facts to flag with `::: version`: the pool size and slab size (4.3.1,
4.3.6); `base64url` availability (4.3.4); `Buffer#slice` legacy status (4.3.2); the
observed `TypeError`/`RangeError` messages and `code`s (4.3.5, 4.3.8: V8 and Node
wording); `Uint8Array` base64 methods exist on 26.14.0 (4.3.4, named); the
`MAX_LENGTH` value (4.3.6); the transfer behaviour of a pooled `Buffer` (4.3.8: observed
on 26.14.0).

## Docs

Fetched 2026-12-20 through the egress proxy (WebFetch, summarised by a small model:
**read only in the parts named; re-fetch what you quote**): `https://nodejs.org/api/
buffer.html` (200, page version v26.15.1, 178,641 characters; read: `Buffer.poolSize`
and its v26.3.0 change, the pool rule (`size < Buffer.poolSize >>> 1`; used by
`allocUnsafe`, `from(array)`, `from(string)`, `concat`; never `alloc`), `slice` legacy
wording, the encodings list and aliases, `base64url` history, the U+FFFD rule, the
`Buffer.from(arrayBuffer)` sharing text, `Blob` history, `readUInt32BE/LE` text; **not
read**: `buffer.constants` values and history, `atob`/`btoa`, `isUtf8`/`isAscii`,
`transcode`, `Buffer.concat`, the `allocUnsafe` warning text, `writeUInt32*`),
`https://nodejs.org/api/string_decoder.html` (200; read in full: constructor, `write`,
`end`, the euro example, "since v8.0.0 each invalid character is one replacement
character"), `https://nodejs.org/api/util.html#class-utiltextdecoder` (200 but the
fetched text **did not reach the `TextDecoder` section**: the `TextDecoder` and
`TextEncoder` claims in this plan come from the probes only; a section writer must
re-fetch `https://nodejs.org/api/util.html` at an offset or the WHATWG standard before
quoting the docs). From 4.2 (fetched earlier): `worker_threads` (a pooled `Buffer` is
cloned: now run, fact 15). Not fetched: `https://encoding.spec.whatwg.org/`, RFC 4648,
the ECMAScript specification, the libuv documentation (HTTP 403 in 4.2: do not retry).

## Notes for section writers

Lessons from reviews/chapter-4.1.md, 4.2.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in the plan is one session's observation.
  Run each example into a saved file and print what the run printed. If a fact does not
  reproduce, say what the run showed and record it in the progress log. The pool offsets
  (1936, 2024, 2408, 3968) depend on what ran before in the process: never copy an
  offset from this plan.
- **`NODE_OPTIONS` first**: `echo "$NODE_OPTIONS"`; memory probes as `env -u NODE_OPTIONS`;
  `timeout 60` on every run.
- **No unmeasured claims.** No "faster in production", "alloc is slower", "pooling is
  faster", "binary is faster", other Node.js versions, Windows or macOS. The `alloc`
  against `allocUnsafe` cost is **not** measured (fact 5): say so or measure at a touched
  size.
- **Never print uninitialised memory** (deviation 6) and never touch a huge `alloc`
  buffer (the 8 GiB run).
- **Docs quotes**: re-read the docs page for each quote (Docs lists what was not read).
  Paraphrase in your own words.
- Pasted blocks equal saved output line for line; the `$ node examples/4.3/x.mts` line
  is the convention; lines that vary (`byteOffset`, non-zero byte counts, the
  uninitialised `DataView` read, timings) are named in the text.
- Examples do not import `acme-orders`. Lab code imports the core only through
  `"acme-orders"` and `#lib/*`; the worker is reached with `new URL("./price-worker.mts",
  import.meta.url)`.
- Tests assert bytes, shapes and error names; never an exact time. Every pool is closed
  in `finally`; every `assert.rejects` that watches a rejection a call will cause is
  attached before the call (4.2.12). The one wait is the bounded `until` poll.
- Process hygiene: every Worker a probe starts is terminated (`await w.terminate()`);
  check with `timeout`. Never `pkill`; bounded waits; no bare `wait`.
- Do not teach: streams (`Readable` and friends: Chapter 4.4), `fs` (4.5), sockets
  (4.7), hashing and `node:crypto` (Part 08), `EventEmitter` beyond using `worker.on`.
  `Readable.from([...])` is allowed with "Chapter 4.4" but this plan does not need it.
- Word counts include headings; ceilings are +8% of the section target and the chapter
  hard cap is 7,000. Wrap prose at 88 columns. Code lines at most 90 characters (shell
  included). Tables only for comparisons (the frame layout in 4.3.9, copy against share
  in 4.3.2, encoding sizes in 4.3.3 or 4.3.4); at most 25% bullets and tables per
  teaching section; the cheat sheet is a code block.
- `check-refs`: forward references to Chapters 4.4 to 4.11, 7.2, 8.2 and 8.11 are
  expected (use "Chapter", not "Section"); the section numbers 4.3.1 to 4.3.14 are
  written in this chapter and resolve. 4.3.8 may cite Section 4.2.6 (written).
- Glossary: update `course/glossary.md` in each section's session, sorted; the 17 rows
  above. The first section writer adds the runtime-facts block to `course/versions.md`;
  no other section edits it.
- 4.2 is closed: do not edit book/04-nodejs/4.2.*; the new `price-pool.mts` differs from
  the 4.2.10 listing and 4.3.10 says so.

## Risks

- **Pool offsets and non-zero counts vary per run** (facts 2, 4, 12): the sections print
  one saved run and say which numbers differ; no test depends on them (the pool-slab test
  asserts `buffer.byteLength > length`, not a size).
- **`Buffer.poolSize` and the 65,600 slab are version facts** (deviation 1): a reader on
  an older Node.js will see 8,192; the version box and the clinic say so.
- **A huge `alloc` that "works"** (fact 6): a reader who touches it will exhaust memory.
  The example prints `length` only and the text warns; no test, no clinic uses it.
- **The frame path is not faster** (fact 17): a reader expecting a speed-up will be
  surprised; the lab reports it plainly and the interview question 9 answers it.
- **Transfer detaches the caller's buffer at dispatch, not at `runFrame`** (prototype
  reading, **not run**): the writer runs it before saying so, or omits the sentence.
- **`price-pool.mts` listing in 4.2.10 is now outdated**: deliberate, stated in 4.3.10;
  the 4.2 probe scripts and tests are unaffected (they passed in the 329 run).
- **`createFrameDecoder` copies per push** (quadratic inside the 1 MiB cap, fact 19): one
  sentence; fine for the lab.
- **Docs coverage** (Docs): `TextDecoder` and several `buffer` sections were not read.
  Mitigation: the writer re-fetches before quoting; claims that rest on probes say
  "observed".
- **The stale-bytes claim** (fact 4) is limited to what ran; a writer must not say
  "another request's data".
- **Test duration**: `npm test` 12 s (4.2: 9.2 s; 4.1: 9.1 s): the 3 new files add under
  0.5 s; no concern.
