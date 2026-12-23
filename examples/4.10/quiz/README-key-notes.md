<!-- file: examples/4.10/quiz/README-key-notes.md
Notes for the writer of 4.10.16 (not in the book). Quiz answers are the lines of
quiz-output.txt (identical in quiz-output-run1.txt); interview topics point to the
section that owns each fact. Nothing here is new: every fact is from 4.10.2 to 4.10.10. -->

## Quiz answers (print quiz-output.txt through build-key.mjs; sections in brackets)

1. `external` and `arrayBuffers` grow; `rss` does NOT reach +40 MiB and `heapUsed`
   does not (a zero-filled Buffer's pages are not touched, so `rss` stays low). Say
   the `rss` reason is "fits", not proven. (4.10.2; also 4.10.13 case 4)
2. `code=null signal=SIGABRT` from `spawn`'s `close`; a shell shows 134 (128 + 6).
   The 134 is arithmetic, not a saved run. (4.10.2)
3. Last two kinds are `Mark-Compact Mark-Compact`, before equal to after (printed
   to one decimal): nothing freed, the heap is full of live data. The plan's lead
   `47.0 (49.5) -> 46.9 (49.5)` did not reproduce (before = after at one decimal);
   the question was adapted. (4.10.3)
4. `handle`: self 100 us, total 1900 us (the 1,800 us of `parse` is in its total, not
   its self). Rule of `cpu-self-total.mts`: a sample owns the gap after it. (4.10.4)
5. A `string` (JSON text; `JSON.parse` gives nodes, startTime, endTime, samples,
   timeDeltas). (4.10.4)
6. 1: `clear()` drops the Map's references only; `newest` still holds one. (4.10.8)
7. 3: `AsyncLocalStorage.bind` returns a NEW function, `off(original)` removes
   nothing. (4.10.8, 4.10.13 case 1)
8. 0 warnings: AbortSignal does not warn by default (events docs, saved in
   leak-shapes-docs-output.txt); a plain `EventTarget` does (`target` row, 1). (4.10.8)
9. Bound listener: 7; plain listener: `undefined` (outside `run`, no store); extra
   live `Tracked`: 1, because the bound function keeps the context, and the
   context holds the record the callback never mentions. The plan's lead (a
   `getStore()` twist) reproduces only in this form; with `--no-async-context-frame`
   see the `leaky (no frame)` row of leak-shapes-output.txt. (4.10.8, 4.6.8)

## Interview topics (answer, follow-up, trade-off, failure mode, ~100 words each)

1. Memory fields: `rss` all process memory; `heapUsed` JS objects; `external` memory
   of C++ objects tied to JS (Buffers); `arrayBuffers` the part of `external` in
   ArrayBuffers/Buffers. A `Buffer` moves `external` and `arrayBuffers`, not `heapUsed`
   (4.10.2, 4.10.13).
2. OOM prints `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation
   failed - JavaScript heap out of memory` after Mark-Compact lines; first: read the
   trace, check the limit (`v8.getHeapStatistics()`), do not just raise the flag
   (4.10.2, 4.10.9).
3. Leak vs allocation rate: the heap floor after Mark-Compact (`--trace-gc`, `gc`
   entries) rises across collections for a leak; rate only changes GC frequency
   (4.10.3).
4. CPU profile: nodes, samples, timeDeltas; self = time in the function itself,
   total = self plus callees; 4.10.4 and the handmade table (checksum/main).
5. Slow handler: three steps with costs (timing marks, a CPU profile, a snapshot or
   report) in order of cost: 4.10.5, 4.10.4, 4.10.6, 4.10.10.
6. Shallow = the object's own bytes; retained = what would be freed if it went; a
   dominator sits on every path from the root (4.10.7).
7. Three snapshots: two can only show what grew once; the third shows what grows
   again (4.10.7; the `AsyncContextFrame: 201 -> 401 -> 601` line is in 4.10.8).
8. Leak shapes: cache, emitter, timer, abort, context, array; fixes in
   leak-shapes-output.txt (bound the Map, `off` the same function, `clearInterval`
   since `unref` does not help, remove the abort listener, `off` the bound function,
   a ring) (4.10.8).
9. A `WeakRef` cache: entries vanish when GC decides, so no bound and a hit rate that
   follows memory pressure; fix is a bounded cache (4.10.9, weak-cache samples).
10. Live node: a diagnostic report (secrets: environment variables, check before
   sharing), `--heapsnapshot-signal` costs (file bytes, timer gap and `VmHWM` ranges
   from samples.mjs), `--inspect` opens a debugger port (use `SIGUSR1` knowingly,
   never expose it) (4.10.6, 4.10.10).
