# Chapter 4.6 — EventEmitter, Async Hooks & AsyncLocalStorage

Status: approved (automatic, 2026-12-21)

Part: 04. Prerequisites: 4.1 (the loop, `process.nextTick` and the microtask drain 4.1.7,
event loop phases 4.1.5), 4.2 (a worker has its own module state, and 4.2.4 says "an
`AsyncLocalStorage` ... the docs say; **not run**": this chapter runs it; the price pool and
its queue 4.2.9), 4.4 (a stream is an `EventEmitter` 4.4.2 "which for now means has `.on`";
`'drain'` awaited with `once` "an awaited event, Chapter 4.6" in 4.4.4; the `'error'`
listener rule and `uncaughtException` in 4.4.7; `pipeline`), 4.5 (the callback form of
`fs.watch` returns "an `EventEmitter`, Chapter 4.6" 4.5.8; `process.stdout.on("error")`
and `EPIPE` 4.5.9 and "Chapter 4.6 awaits `'drain'`"; the unhandled `'error'` of a stream
created too early 4.5.4, 4.5.12; the store `openOrderStore` 4.5.12 that Lab B decorates;
`process` as a source of events: `'beforeExit'`, `'exit'` 4.5.10), 1.6.2 (microtasks), 1.6.4
(promises, unhandled rejection), 1.6.6 (async iterators, `for await...of`: what `events.on`
returns), 1.7.5 (`EventTarget`, `AbortSignal`, `{ once: true }`: **owned there**; this
chapter owns the bridge to `EventEmitter`), 1.7.7 (`using`, `Symbol.dispose`: a
subscription is a `Disposable`), 1.7.9 (the listener-leak clinic that names
`getEventListeners` "Chapter 4.6"), 1.9.3 (memory leak), 1.11.4 to 1.11.9 (the typed
`EventBus`: the same idea in a smaller form; "Node's `EventEmitter` is Chapter 4.6"),
2.5.3 (React context: **comparison in one sentence only**), 3.8.10 (tenant), 1.1.7
(`node:test`). Forward only (one plain sentence each, no teaching; "Chapter", not
"Section"): Chapter 4.7 (`http.Server`, `IncomingMessage`, sockets are emitters; **the
request context is wired into the HTTP handler there, and 4.7 runs context across the
handler and `req.on("data")`**), 4.8 (the structured logger, log fields, the correlation
id; this chapter writes a ten-line `log()` only to show the context arriving), 4.9
(`ChildProcess` is an emitter; a child process does not inherit a context), 4.10
(`getEventListeners` and `--trace-warnings` as leak clues; heap snapshots find the retained
listeners), 4.11 (`process.once("SIGTERM")`, closing emitters at shutdown), Chapter 5.6
(request context in NestJS: named once), Part 07 (Chapters 7.9 and 7.10: a durable queue
and event-driven design replace the in-process emitter).

## Scope

How Node.js code announces that something happened, and how it keeps knowing **on whose
behalf** it is running. One idea carries the chapter: **a listener runs where the emitter
calls it, not where it was registered, and the same is true of every callback; a
promise's continuation is the exception that keeps its place**. Two halves, each layer
added when the previous cannot answer the next question. Half one, **events**: what
`emit` does (synchronous, in registration order, `once`, `off`, `prependListener`), what
`'error'` does (the one event with a rule: no listener means a throw) and what an `async`
listener does with a rejection (`captureRejections`), what a leaked listener costs (the
limit warning, `getEventListeners`), how to *await* an event (`events.once`, `events.on`,
`'drain'`) and how the same ideas meet the web's `EventTarget` and `AbortSignal`. Half
two, **context**: the problem (a request id has to reach a line of code that nobody passed
it to), `AsyncLocalStorage` (`run`, `getStore`), where it flows (every row of a
fifteen-line table) and where it does not (a shared emitter's listener, a callback queue, a
worker thread), `run` against `enterWith`, the repairs (`bind`, `snapshot`,
`AsyncResource`, `EventEmitterAsyncResource`), what the legacy `async_hooks` layer is and why
the docs say to migrate away, `diagnostics_channel` in one paragraph, what a context
costs (measured, one machine) and the request-id log line. It ends in two labs that extend
`acme-orders/server/`: a request context, then a typed event emitter around the file store
that reports which request caused each event.

Out of scope, named in one sentence at most: `EventEmitter` internals and the
`events.EventEmitter` source (4.6 teaches use, not the implementation), `domain` (deprecated;
`usingDomains` seen in a property list: **not run, not read**), `NodeEventTarget`
(`events.once(target)` and `addAbortListener` only; the `NodeEventTarget` method list:
docs named, **not run**), `Event` subclasses and `composedPath` (DOM, no hierarchy in
Node.js: one docs sentence), `emitter.on("newListener")` and `'removeListener'` (named,
**not run**), `events.listenerCount` (static; named), `events.EventEmitter.init`
(not documented), `AsyncLocalStorage` with `http.createServer` (**4.7 runs it**: this
chapter simulates requests with plain function calls and says so), with `fetch`/undici,
`vm`, `node:test`'s own contexts and Next.js (named), `executionAsyncResource` and
`AsyncHook`'s `before`/`after`/`promiseResolve` bodies (named, **not run**; a count of
`init` types is the only hook run), `asyncHook.disable` ordering, the promise-tracking
cost caveat of `async_hooks` beyond the one measured line, `process.on("error")` (the
docs mark an `EventTarget` route to it deprecated: quoted, **not run**), `util.promisify`
of an emitter-based API (4.5.2 owns `promisify`), OpenTelemetry and logging libraries
(4.8, Part 09; no claim about what any library does internally), a durable queue and an
outbox (Part 07), Web `BroadcastChannel` and `MessagePort` (4.2), Windows, macOS, Node.js
versions other than 26.14.0 (the docs pages read are v26.15.1; behaviour on 26.15.1 **not
run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192` and runs as
**root**. Memory and per-call cost probes (facts 4 and 11) run as `env -u NODE_OPTIONS
node ...` (4.2 to 4.5 convention; the first output line prints `NODE_OPTIONS ""`); every
probe ran under `timeout`. The leak-memory probe runs with `--expose-gc`. Probes that
need a pipe (`| head -1`) read `PIPESTATUS`. **No port is opened**: ports **3651 to 3654**
are reserved and unused (4.1 used 3601 to 3610, 4.2 3611 to 3614, 4.3 3621 to 3624, 4.4
3631 to 3634, 4.5 3641 to 3644). `fs.watch` examples work in `mkdtemp` folders under
`os.tmpdir()` removed in `finally`. A `Worker` is started from a file (the lab fixture) or
`eval` source and awaited on `'exit'`. If a later section prints `/proc/self/fd` counts:
the fresh-process baseline is **20** (4.5 review F-3); print a difference. Test baseline of
`acme-orders`: **368** (`npm test` 18.2 s on the scratch copy; 368 pass, 0 fail);
`node --test server/test/` **62** (4.5 review).

## Verified facts already in hand

Every item was run on 2026-12-21 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use
26`; `node -v` printed `v26.14.0`), Linux x86_64, 4 CPUs, root, in `.../scratchpad/p46`
(probes `basics.mts`, `err.mts`, `leak.mts`, `leakmem.mts`, `awaited.mts`, `onhwm.mts`,
`drain.mts`, `builtin.mts`, `epipe46.mts`, `als.mts`, `als2.mts`, `misc.mts`, `hooks.mts`,
`impl.mts`, `cost.mts`) and `.../scratchpad/ao46` (a copy of `acme-orders` made as in 4.3 to
4.5: `tar` without `node_modules` or `dist`, `cp -al` of the **two** `node_modules` folders
(root of `acme-orders` and `web-next`); without the `web-next` one `npm test` fails 5
tests: a scratch-copy artefact). Probes that print numbers ran at least twice (the
cost probe three times); numbers said to vary are samples. None of this is book text:
every section writer re-runs the item into a saved file and replaces any number that
differs. Plan numbers are leads, not results.

1. **Emit and listeners** (4.6.2; `basics.mts`). `emit` is synchronous: after `emit` returns,
   every listener has run; it returns `true` if there were listeners and `false` if not
   (`emit("nobody")` `false`). Order: registration order, with `prependListener` first
   (`P, A 1,2, once, this===e true, arrow`). A `once` listener ran once and was removed
   (`listenerCount` 5 then 4). In a `function` listener `this` is the emitter; an arrow
   keeps its own. A listener **added during an emit** was not called in that emit (counter
   1, then 12 after the second emit); a listener **removed during an emit** still ran in
   that emit (`['first','second','first']`: second ran once, in the emit that removed it).
   The same function registered twice counts twice and `off` removes one registration (2
   then 1). `listeners("a")` returns the original function for a `once` registration
   (`=== fn` true) and `rawListeners` the wrapper (`false`); `off(name, fn)` removes it
   by the original. `on` returns the emitter. A **listener that throws** makes `emit`
   throw and **later listeners do not run** (`emit threw boom`, the second listener's
   line never printed: the same rule as the core `EventBus`, Section 1.11.4). An `async`
   listener: `emit` returned `true` at once and the listener's second half ran later.
   Docs read ("Asynchronous vs. synchronous"): listeners are called synchronously in
   registration order; switch to async with `setImmediate` or `process.nextTick`.
2. **Emitters you already use** (4.6.2, 4.6.3, 4.6.5; `builtin.mts`, `epipe46.mts`).
   `fs.watch(dir, cb)` returns an **`FSWatcher`** and `instanceof EventEmitter` is `true`
   for it, for `process` (class name `process`), for `createReadStream`'s stream,
   `process.stdout` and a `Worker`. Watching a folder while a file was written gave
   `rename:a.txt` then `change:a.txt` (names, not counts, are asserted: 4.5.8's rule);
   after `w.close()` a `'close'` event arrived with no arguments (`once(w, "close")`
   resolved `[]`); `watch(missingPath)` threw `ENOENT` **synchronously**. `process.once(
   "beforeExit", ...)` ran. `process.stdout.on("error", handler)` with `if (err.code ===
   "EPIPE") process.exit(0)`: `node epipe46.mts | head -1` printed `line 0` and exited 0
   (`PIPESTATUS`: **4.5.9 ran the same case**; this is the same handler seen as an
   emitter listener; cross-reference, run once more).
3. **The `'error'` rule and `captureRejections`** (4.6.3; `err.mts`). `emit("error", err)`
   with **no `'error'` listener** threw the error: exit **1**, the stack followed by
   `Emitted 'error' event at:`; with a listener `emit` returned `true` and the listener
   ran. A **non-`Error` payload** (`"just a string"`) threw an `Error` with code
   **`ERR_UNHANDLED_ERROR`**, message `Unhandled error. ('just a string')` and a `context`
   property holding the string. An event that is merely *named* `failed` with no listener:
   `emit` `false`, nothing thrown (**the rule belongs to the name `'error'` only**).
   `events.errorMonitor`: a listener on `errorMonitor` saw `m` **and the throw still
   happened** (a monitor does not handle). An `async` listener that throws, no capture: `emit`
   returned, then the process exited 1 as an **unhandled rejection** (the 1.6.4 rule, with
   the stack of the listener). `new EventEmitter({ captureRejections: true })` with
   an `'error'` listener: the error event received `async boom` and `emit` had returned
   `true`; **with capture on and no `'error'` listener** the process crashed, exit 1
   (`throw er; // Unhandled 'error' event`); a `[Symbol.for("nodejs.rejection")]`
   method received `(err, "go")`; `EventEmitter.captureRejections` default `false`. Docs
   read: `captureRejections` **no longer experimental v17.4.0 and v16.14.0**; the
   `'error'` events a captured rejection produces have no catch handler "to avoid
   infinite error loops": **do not use async functions as `'error'` handlers**.
4. **Leaks and the warning** (4.6.4; `leak.mts`, `leakmem.mts`). 12 listeners for one
   event on a default emitter: `getEventListeners(bus, "order").length` 12 and **one**
   warning at the **11th** (`MaxListenersExceededWarning: Possible EventEmitter memory
   leak detected. 11 order listeners added to [EventEmitter]. MaxListeners is 10. Use
   emitter.setMaxListeners() to increase limit`; `(Use node --trace-warnings ...)`; the
   `'warning'` event on `process` saw `name` `MaxListenersExceededWarning`; the 12th added
   **no second warning**: **the writer adds 30 listeners and prints the count of
   warnings**). `--trace-warnings` printed a stack through `_addListener`. `setMaxListeners(20)`:
   no warning; `setMaxListeners(0)`: 50 listeners, no warning (docs: `Infinity` or `0`
   means unlimited; **not a hard limit**: more listeners are still added). **`AbortSignal`**:
   12 `{ once: true }` listeners, `getMaxListeners(signal)` **0** and no warning (docs:
   `defaultMaxListeners` has no effect on `AbortSignal`; Section 1.7.9's clinic); after
   `setMaxListeners(5, signal)` and 7 listeners: `Possible EventTarget memory leak
   detected. 6 abort listeners added to [AbortSignal]. MaxListeners is 5. Use
   events.setMaxListeners() to increase limit`. **Cost of a leak** (`env -u NODE_OPTIONS
   node --expose-gc leakmem.mts`): a shared emitter with `setMaxListeners(0)`, 200
   "requests" each adding a listener that captures a 1 MiB `Buffer`: after `gc()`
   `listeners 200 arrayBuffers MiB 200`; with `off` at the end of each request `listeners 0
   arrayBuffers MiB 0` (samples of `arrayBuffers`; the shape is 200 against 0).
5. **Awaiting events** (4.6.5; `awaited.mts`, `drain.mts`, `onhwm.mts`). `await once(e,
   "ready")` resolved with **an array** of the emit's arguments (`[1, 'two']`); an
   `'error'` emitted while waiting **rejected** it (`bad`) and `e.eventNames()` was `[]`
   afterwards (its listeners are removed); a `signal` abort rejected `AbortError` with
   code `ABORT_ERR` and left `eventNames()` `[]`. **Missed events** (docs read: "Caveats
   when awaiting multiple events"): three `emit("n", i)` in one tick, `await once(e, "n")`
   saw only the first (`once saw only [ 1 ]`, listeners 0). `events.on(e, "n", { signal })`:
   three events emitted before the loop started were all delivered (`[1, 2, 3]`), then
   the abort ended the loop with `AbortError`; **`break`** left `eventNames()` `[]`;
   `{ close: ["done"] }` ended the loop normally; an `'error'` emit rejected the loop
   (`loop err`). **Default `on` buffers without bound**: 100,000 emits before the first
   read were all received (`default: pause calls 0 buffered and received 100000`); with
   `{ highWaterMark: 4, lowWaterMark: 1 }` on an object with `pause()` and `resume()` methods
   10 emits gave 1 `pause()` call (docs: options added v20.0.0, renamed v22.0.0 and
   v20.13.0; **the writer re-reads the option text; resume behaviour not shown**).
   **`'drain'`**: a `Writable` with `highWaterMark` 16 and ten 10-byte writes returned `false`
   **5 times**, the loop `await once(sink, "drain")`ed each time and left 0 `drain`
   listeners; a writable that failed made `once(bad, "drain")` **reject with the stream's
   error** (`disk full`): the stream emits `'error'`, so `once` rejects (this is 4.4.4's
   awaited event, run).
6. **`EventTarget` bridge** (4.6.6; `awaited.mts target`, `misc.mts`). A listener on an
   `EventTarget` receives an **`Event`** (`CustomEvent` with `detail`), not the emit's
   arguments; `await once(target, "go")` worked (docs: "intentionally generic ... which has
   no special `'error'` semantics") and resolved `[Event]`. A listener that **throws**:
   `dispatchEvent` returned `true` and the error arrived at `process.on("uncaughtException")`
   **after** the call returned (docs: "treated as an uncaught exception on
   `process.nextTick()`"; the other listeners still run); an **`async` listener's
   rejection** did the same (`async listener rejected`; docs: "automatically captured").
   `dispatchEvent(new Event("error"))` with no listener: `true`, **no throw** (the `'error'`
   rule is EventEmitter's). `AbortSignal` `instanceof EventTarget` `true` and `typeof
   signal.on` `undefined`; `new EventEmitter().addEventListener` is `undefined`; a
   `{ handleEvent }` object works as a listener; `events.addAbortListener(signal, fn)` ran
   `fn` on abort and returned a `Disposable` (`d[Symbol.dispose]()`). Docs: there is no
   hierarchy or propagation in Node.js's `EventTarget`; `getEventListeners(target, name)` is
   "the only way to get the event listeners" of an `EventTarget`.
7. **Where `AsyncLocalStorage` flows** (4.6.7; `als.mts`). Two handlers, `A` and `B`, run
   with `Promise.all`; each prints the store at 15 checkpoints inside `als.run({ id },
   ...)`: sync start, after `await null`, `timers/promises` `sleep`, `setTimeout`,
   `setImmediate`, `process.nextTick`, `queueMicrotask`, `fs/promises` `readFile` (pool),
   callback `fs.readFile` (pool), `pbkdf2` callback (pool), a `Readable`'s `'data'` event
   (twice), a `Transform`'s `transform`, a `for await` inside `pipeline`, `promisify
   (setTimeout)`: **all 15 printed their own id**, 15 for A and 15 for B; outside the run
   `none`. A `new AsyncLocalStorage().getStore()` **inside a `Worker`**: `undefined`; a
   `'message'` handler registered on the main side inside `run` saw the main context (the
   context belongs to the thread; the worker sees nothing). `run(store, fn, ...args)`
   returned the callback's value and passed the arguments; a **throw** left the context
   exited (`after throw none`); nested `run` restores the outer on return; `exit(fn)` ran
   with `none` and the outer was back after it; **a store is a reference**: mutation
   through `getStore()` is visible to the object's holder (`mutated`): freeze what you
   store. A custom `thenable` awaited in A resolved with A. Docs read: the logger example
   (`asyncLocalStorage.run(idSeq++, ...)` with `http`), "Each instance ... independent
   storage"; `run`'s throw rule; stable since v16.4.0, `name` and `defaultValue` options
   v24.0.0 (probe printed `name request default anon`).
8. **`run` against `enterWith`, and lost context** (4.6.8; `als2.mts`, `misc.mts`).
   `enterWith("x")` **in an `async` function called from the top level**: the caller's
   synchronous code afterwards saw the store (`sync part after calling async fn:
   enterWith`), so did `after await p` and **a timer the top level started later**: the
   store leaked out of the function. `als.disable()` gave `undefined` and a later `run` worked
   (docs: `disable()` required before an instance can be garbage collected). Docs: `enterWith`,
   `exit` and `disable` are **Stability 1 - Experimental**; `run` and `getStore` are not; "run()
   should be preferred over enterWith() unless there are strong reasons"; the docs' own
   `enterWith` example runs inside an emitter listener and shows the store
   persisting to the next listener. `withScope(store)` (`using`; added **v25.9.0**,
   Experimental) printed `scoped` (docs: the same synchronous-part caveat for `async`
   functions). **Lost context**: a listener registered in `A` and emitted from `B`
   **printed `B`**; emitted at the top level **`none`**. Repairs, each printed `A` from
   `B`: `AsyncLocalStorage.bind(fn)` (static), `AsyncResource.bind(fn)`, `const snap =
   AsyncLocalStorage.snapshot(); snap(() => ...)` (docs: `bind` and `snapshot` **stable
   v23.11.0 and v22.15.0**, added v19.8.0 and v18.16.0). **Queues**: a callback job
   pushed in `A` and pumped in `B` printed `B`; a promise-based queue's continuation
   printed `A`; an `AsyncResource`-wrapped job printed `A`. `await once(em, "e")` in A,
   emitted from B: the continuation printed **`A`** (a promise keeps its place; a
   listener does not). `new EventEmitterAsyncResource({ name: "Q" })` created in `A`:
   its listener printed `A` when emitted from `B` (the plain emitter printed `B`); docs
   (since v17.4.0 and v16.14.0): "all events emitted ... will run within its async
   context". **Observed mutant**: `enterWith` inside the lab's `withContext` fails the
   "gone after the call" test and **passes** the interleaved-requests test (each
   continuation captured its own context): the leak, not mixing, is what a test must look
   for.
9. **`async_hooks` and the rest of the legacy layer** (4.6.9; `hooks.mts`, `misc.mts`).
   Docs (read, whole page): the module is **Stability 1 - Experimental** with "Please
   migrate away from this API, if you can", "We strongly discourage the use of the
   async_hooks API" and the two alternatives it names (`AsyncLocalStorage`,
   `process.getActiveResourcesInfo()`). The exports are `AsyncLocalStorage`,
   `createHook`, `executionAsyncId`, `triggerAsyncId`, `executionAsyncResource`,
   `asyncWrapProviders`, `AsyncResource`. In an ES module's top level `executionAsyncId()`
   was **0** and a `Promise.then` callback printed `0 0` with no hook (docs: "promise
   executions are not assigned asyncIds by default"; the docs example prints `eid 1 tid 0`
   in CommonJS: **observed difference**, print one and say which); a `setTimeout` callback
   had `executionAsyncResource().constructor.name` `Timeout` (the ids vary: print no id).
   `createHook({ init }).enable()` around one `readFile` and one `setTimeout` counted
   `FSREQCALLBACK=1 PROMISE=8 Timeout=1` (a count that varies). A hook that **throws**:
   the process printed the stack and exited **1** and the `uncaughtException` listener
   **did not run** (docs: "all 'uncaughtException' listeners are removed"). `console.log`
   inside `init` recurses (docs "Printing in AsyncHook callbacks": **named from the
   docs; the `console` mode of `hooks.mts` is written but not run: the writer runs it
   with `writeSync` or says docs only**). **`AsyncResource`** (docs): "designed to be
   extended by the embedder's async resources"; `runInAsyncScope(fn, thisArg, ...args)`,
   `bind`, `emitDestroy`; the Worker-pool example (`WorkerPoolTaskInfo extends
   AsyncResource`, `done()` calls `runInAsyncScope(callback, ...)`) and "Integrating
   `AsyncResource` with `EventEmitter`" ("Event listeners triggered by an EventEmitter
   may be run in a different execution context than the one that was active when
   `eventEmitter.on()` was called"). **`diagnostics_channel`** (`misc.mts dc`): Stability
   2 (stable since v19.2.0 and v18.13.0); `channel("acme:order")`, `hasSubscribers`
   `false` then `true` after `subscribe`, the subscriber got `(message, name)`, `publish`
   with nobody returned `undefined`; a **subscriber that throws** made `publish` return
   normally and the error reached `uncaughtException` (docs: "Any errors thrown in the
   message handler will trigger an 'uncaughtException'"); the built-in channel
   `http.server.request.start` accepted a subscriber (`hasSubscribers` `true`; **no server
   was run: 4.7**). Docs: `tracingChannel` **stable since v26.8.0**, `boundedChannel` added
   v26.1.0 **Experimental**, channels "may also be acquired at runtime but it is not
   encouraged". The docs' built-in channel list (console, crypto, HTTP, HTTP/2, modules ...)
   is **named, not run**.
10. **What a context costs** (4.6.10; `cost.mts`, `env -u NODE_OPTIONS`, 200,000 calls of an
    `async` function with three `await null` after 60,000 warm-up calls, nanoseconds per
    call, three runs each). No context **342, 255, 263**; `als.run` around each call **710,
    744, 686**; `run` plus a `getStore()` inside **810, 751, 788**; an enabled
    `createHook({ init() {} })` **1,105, 1,259, 1,388**; with `--no-async-context-frame`:
    `run` **2,302, 2,227, 1,995** and `run` plus `getStore` **1,909, 1,821, 1,791**.
    **Observed implementation**: the stack of an `als.run` call names
    `node:internal/async_local_storage/async_context_frame` by default and
    `.../async_hooks` under `--no-async-context-frame`. Docs (`cli.html`, read): the flag was
    added v24.0.0 and "Disables the use of AsyncLocalStorage backed by AsyncContextFrame and
    uses the prior implementation which relied on async_hooks ... retained for
    compatibility with Electron and for cases where the context flow may differ"; the
    `async_context` page does **not** name `AsyncContextFrame` (**observed**). The book
    prints one saved run and says: samples, one machine, a loop of tiny calls; **no claim
    about a request's total cost**; derived ratios as arithmetic of saved numbers.
11. **The lab prototype** (4.6.11, 4.6.12; scratch `ao46`, `acme-orders/server/`). Files
    written afresh by the section writers from these shapes (**the prototype is not
    copied into the repo**):
    - `server/src/context/request-context.mts`: `RequestContext { requestId, tenantId }`,
      `MissingContextError`, one module-level `AsyncLocalStorage<RequestContext>`,
      `withContext(context, fn)` (`storage.run` of a **frozen copy**), `getContext()`,
      `requireContext()` (throws `MissingContextError`), `bindContext(fn)` (`AsyncLocalStorage.bind`).
      `server/test/fixtures/context-worker.mts` (posts `getContext() ?? null` from a worker).
      **6 tests** (`request-context.test.mts`): no context outside (`getContext()`
      `undefined`, `requireContext()` throws `MissingContextError`); the context
      survives `await`, `sleep`, `setImmediate`, a callback `readFile` and a stream `'data'`
      event (six checkpoints) **and is `undefined` again after the call**; two interleaved
      requests (`sleep((n + i) % 3)`) never see each other's id (5 checks each); the stored
      context is a frozen copy (`notEqual` to the argument, `Object.isFrozen`); a callback
      queue run in another context sees that context unless `bindContext` was used
      (`["req-5", "req-4"]`); a worker started inside `withContext` reports `null` (the
      fixture URL `new URL("./fixtures/context-worker.mts", import.meta.url)`; Node runs
      `.mts` in a worker, as the price pool's worker does).
    - `server/src/events/server-events.mts`: `ServerEventMap { "order.stored": [OrderStored];
      error: [Error] }` and `class ServerEvents extends EventEmitter<ServerEventMap>`
      (`@types/node` 26.6.6: `EventEmitter<T extends EventMap<T>>` with tuple-typed
      payloads; `tsc -p server` clean) with `super({ captureRejections: true })` and
      `subscribe(name, listener): Disposable`; `withEvents(store, events): OrderStore`
      (a decorator: `put` awaits the store's `put`, then `emit("order.stored", { ref,
      requestId: getContext()?.requestId })`; every other member delegates; getters for
      `size`, `logSize`, `repairedTail`). **6 tests** (`server-events.test.mts`): order
      and synchronous delivery with `prependListener`; `emit("error", ...)` with no listener throws
      and with one delivers; an `async` listener that rejects reaches `'error'` (the
      `once(events, "error")` promise **created before the emit**); a `using` subscription is
      gone after the block (`listenerCount` 0); **twenty concurrent `put`s through the real
      file store, each inside its own `withContext`, each event carries its own request id**
      (the store's serial promise chain, 4.5.12, does not break the context); a `put`
      outside any request reports `requestId` `undefined`.
    - Typecheck: `tsc -p server` clean; `npm run typecheck` exit 0. The `ServerEvents.subscribe`
      cast (`listener as never`) is the one place the generic overloads do not line up
      (**the writer finds the cleanest form that type-checks and prints that**).
    - **Mutants** (scratch): `enterWith` instead of `run` in `withContext` fails **1** test
      (the "gone after the call" check) and the interleaved test **still passes**;
      `super()` without `captureRejections` fails **1** (the rejecting-listener test: the
      rejection is unhandled and the test fails with `Error: late`).
12. **Counts** (scratch `ao46`, runs of `npm test`): baseline **368** (18.2 s) + 6 + 6 =
    **380**, 380 pass, 0 fail, **15.3 and 15.5 s**; `npm run typecheck` exit 0; `node
    --test server/test/` **74** (62 before). After Lab A: **374** (368 + 6; `node --test`
    68); after Lab B: **380** (74).

Not verified (the book says "not run" where a section needs the claim): Windows and macOS
(`fs.watch` events, worker start-up), `AsyncLocalStorage` through `http.createServer`
(4.7), `fetch`/undici and other libraries' context behaviour, `AsyncContextFrame` beyond
the observed stack and the flag text, `enterWith`'s effect on a keep-alive connection
(4.7), the cost of a store that holds a large object or of a very deep `run` nesting, the
memory cost of the context frames, `events.on` `pause()`/`resume()` timing, the `newListener`
and `'removeListener'` events, `NodeEventTarget`'s methods, the `console.log`-in-a-hook
recursion (docs only unless the writer runs it), `process.on("error")`, `executionAsyncResource`,
`domain`, the docs' built-in `diagnostics_channel` channels (named only), Node.js
26.15.1, the `async_hooks` ids in CommonJS against ESM (the docs' `eid 1` against the
run's 0).

## Sections (16)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.6.01-why-this-matters.md | 1, 2 | 170 |
| 2 | `EventEmitter`: `emit` is a function call that runs every listener | 4.6.02-emitter-basics.md | 3 | 430 |
| 3 | The `'error'` event and `captureRejections` | 4.6.03-error-event.md | 3 | 390 |
| 4 | Listener leaks: the limit warning, `getEventListeners` and cleanup | 4.6.04-listener-leaks.md | 3 | 360 |
| 5 | Awaiting events: `events.once`, `events.on` and `'drain'` | 4.6.05-awaiting-events.md | 3 | 430 |
| 6 | `EventTarget`, `AbortSignal` and the bridge to `EventEmitter` | 4.6.06-eventtarget-bridge.md | 3 | 300 |
| 7 | `AsyncLocalStorage`: a context that follows the call | 4.6.07-als-basics.md | 3 | 430 |
| 8 | `run` against `enterWith`, and where the context is lost | 4.6.08-run-enterwith-lost.md | 3 | 400 |
| 9 | `AsyncResource`, queues and the legacy `async_hooks` layer | 4.6.09-asyncresource-hooks.md | 3 | 400 |
| 10 | What a context costs, and the request-id log line | 4.6.10-cost-request-log.md | 3 | 340 |
| 11 | Guided lab A: the request context | 4.6.11-lab-request-context.md | 4 | 380 |
| 12 | Guided lab B: typed server events around the file store | 4.6.12-lab-server-events.md | 4 | 400 |
| 13 | Common mistakes and debugging clinic | 4.6.13-common-mistakes.md | 5 | 220 |
| 14 | Exercises (6) | 4.6.14-exercises.md | 6 | 130 |
| 15 | Interview (10) and quiz (9) | 4.6.15-interview-quiz.md | 7, 8 | 290 |
| 16 | Summary, cheat sheet, answer key | 4.6.16-summary-answer-key.md | 9, 10 | 850 |

Total **5,920** prose words (headings count), under the Part plan's 6,400 and 1,080 under
the 7,000 cap on purpose: **chapters 4.4 and 4.5 each grew 500 to 900 words in their
review fix passes, mostly in the answer key** (4.4 grew 1,021 words in its review, 5,507
to 6,528; 4.5's plan of 6,180 ended at 6,916), so this plan sets the answer key at a realistic **850** (the six solutions printed
in full, the quiz answers with section numbers and interview notes as short paragraphs;
4.5.16 landed at 1,105 for 380 planned) and the core sections at the length they land at
(4.5's core sections landed 40 to 230% over their plan: **writers land on target, not on
ceiling**). Section ceilings are +8% of the target (sum 6,395); the chapter total after review
fixes should land near 6,700 to 6,900. Shape as 4.1 to 4.5: nine core sections (2 to 10),
two labs, clinic, exercises, one questions file, one answers file. **Deviation 1**:
nine core sections cover the outline's list; `diagnostics_channel` is one paragraph in
4.6.9 (the Part plan: "named"), `AsyncResource` for pools and `async_hooks` status share
4.6.9. **If the chapter lands over 6,900 after the writers return**, trim in this order:
4.6.9's `diagnostics_channel` paragraph, 4.6.6's `handleEvent` and `NodeEventTarget` sentence,
4.6.10's `withScope` sentence (4.6.8), 4.6.4's memory run (keep the 200 against 0 as one
line), 4.6.5's `on` water-mark sentence, 4.6.2's `rawListeners` sentence. No core section
may be merged away: each teaches one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.6/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples`, **no import of `acme-orders`**), each with a saved `*-output.txt`
(and `-output-run1.txt` where a number varies), a pasted `text` block equal to the saved
file line for line, a check script mapping every block to a file, and one `probe-*.sh` per
section that runs its examples twice (4.1 to 4.5 practice). Memory and per-call examples
run as `env -u NODE_OPTIONS node ...` and print `NODE_OPTIONS ""` first. Crash modes (an
unhandled `'error'`, a hook that throws) are run with a mode argument and `2>&1 | head`,
with the exit code printed by the probe from `PIPESTATUS`. None opens a port; every
`fs.watch` example works in a `mkdtemp` folder removed in `finally`.

1. Why this matters, objectives, prerequisites (170). Scenario: Acme Orders has a store
   that writes a line per order (4.5) and no way to tell anyone it did; ops want a log line
   that names the **request** that caused each write, and nobody wants to pass a request
   id through nine function signatures. Six questions, each run later: what `emit` does
   to the caller and to the listeners (4.6.2); what happens when something fails inside an
   event (4.6.3); what a forgotten listener costs (4.6.4); how to wait for an event
   without a callback (4.6.5, 4.6.6); how a request id reaches code that was not handed
   it (4.6.7); and where it silently stops (4.6.8, 4.6.9, 4.6.10). Six objectives (say what
   `emit` runs and in which order; handle `'error'` and a rejecting listener without
   crashing or hiding the failure; find and remove a leaked listener; await an event with a
   cancel path; carry a request context through `await`, timers and streams and name the
   three places it is lost; choose `run` over `enterWith` and say what a context costs). Chapter
   heading and `::: version` box: Node.js 26.14.0 (v26.15.1 current, pin kept: versions.md),
   TypeScript 6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test` only), Linux x86_64, 4
   CPUs, root; **"`AsyncLocalStorage`'s `run` and `getStore` are stable; `enterWith`, `exit` and
   `disable` are Stability 1 (docs); the whole `async_hooks` module is Stability 1 with a
   'migrate away' note; on this version `AsyncLocalStorage` is built on
   `AsyncContextFrame` (observed; the docs page does not say so; `--no-async-context-frame`
   selects the old one); `captureRejections` has been stable since v17.4.0;
   `diagnostics_channel`'s `tracingChannel` is stable since v26.8.0"**; the `NODE_OPTIONS`
   sentence from 4.2.1 in one clause. No terms; no run output.

2. `EventEmitter`: `emit` is a function call that runs every listener (430). Motivation:
   a stream, a file watcher, the `process` object and a worker all say "tell me when": the
   same class sits under them, and its one surprise is that it is **not asynchronous**.
   Intuition: a notice board with a sign-up sheet (`on`), and a clerk who, when something is
   posted, walks the sheet top to bottom and **hands each signed name the notice before
   doing anything else** (`emit`). Defines **`EventEmitter`** (`on`, `once`, `off`,
   `prependListener`, `emit`, `listenerCount`; `emit` calls every listener synchronously in
   registration order with the arguments and returns whether there were any; `this` is
   the emitter in a `function` listener; a throwing listener throws out of `emit` and the
   rest do not run; **an `async` listener is a function that returns a promise `emit`
   ignores**). Runs: `examples/4.6/basics.mts` (fact 1): order with `prependListener` and
   `once`, **listener added and removed during an emit**, `off` and the same function twice,
   a throwing listener, an `async` one; `examples/4.6/builtin.mts` (fact 2): which objects
   you already use are emitters (`fs.watch` callback form returning an `FSWatcher`, `process`,
   a read stream, `process.stdout`, a `Worker`), the `rename`/`change` events of a folder
   write, `'close'`, `ENOENT` thrown synchronously: **this keeps 4.5.8's and 4.4.2's
   promises**. The core `EventBus` of Section 1.11.4 is the same idea with typed names
   and none of the rules below (one sentence, no code). What-ifs: `class Orders extends
   EventEmitter` (the usual shape; used in Lab B); `emit` inside a listener (re-entrancy:
   named); `removeAllListeners` on someone else's emitter (named as a hazard). Common
   mistake: assuming `emit` is asynchronous (a listener that blocks blocks the emitter's
   caller: 4.1's loop rule); a listener added after the event. Trade-off: `EventEmitter`
   for in-process "something happened" with several readers; a function argument for one
   reader; a queue (Part 07) when the message must survive a restart. Performance: each
   `emit` is a loop over the listeners (not measured). Security: a listener runs with
   the emitter's authority; never pass a secret in an event payload that a plugin may read
   (named). Testing: assert after the `emit` returns (it is synchronous), no sleep.
   Terms: `EventEmitter`. Cross-references: 1.7.5, 1.11.4, 4.1.7, 4.4.2, 4.5.8, 4.2.

3. The `'error'` event and `captureRejections` (390). Motivation: `'error'` is the one event
   name with a rule, and the rule decides whether a failed stream or watcher crashes the
   process; 4.4.7 and 4.5.4 each met it; this section owns it. Intuition: a fire alarm
   with no bell fitted: the alarm still goes off, and the building (the process) is told
   by the fire. Defines the **`'error'` event rule** (`emit("error", err)` with no listener
   **throws** `err` (a non-`Error` becomes `ERR_UNHANDLED_ERROR`); with a listener it is
   delivered and `emit` returns `true`; the rule belongs to the **name**; `events.errorMonitor`
   observes without handling) and **`captureRejections`** (the constructor option or
   `EventEmitter.captureRejections`: a rejection of an `async` listener is sent to the
   `'error'` event, or to the `Symbol.for("nodejs.rejection")` method; **without an
   `'error'` listener it is the same crash**; do not make an `'error'` listener
   `async`). Runs: `examples/4.6/errors.mts` with a mode argument (fact 3): the crash and
   its `Emitted 'error' event at:` line, the string payload and `ERR_UNHANDLED_ERROR`, an
   event named `failed` (no throw), `errorMonitor`, the async listener without capture
   (**unhandled rejection, exit 1**), with capture, with capture and no listener (crash),
   with the rejection symbol; `examples/4.6/stdout-error.mts` (fact 2): **`process.stdout.on(
   "error")` with `EPIPE`** and `createReadStream("/nonexistent")` created with no listener
   yet (the 4.5.4 and 4.5.12 crash, in one run): the same rule, three owners. What-ifs:
   a listener that throws inside an `'error'` handler (named); the global
   `EventEmitter.captureRejections = true` (named; the docs: changes the default for all new
   instances: why the lab sets it per instance). Common mistake: **no `'error'` listener on
   something long-lived** (a watcher, a socket); an `async` `'error'` handler; creating the
   resource before you can attach the listener (4.5.12's bug). Trade-off: handle `'error'`
   where you can act on it; let it crash where you cannot (4.8 owns the process-level
   policy). Performance: none. Security: an error's message may carry a path or a secret: do
   not echo it to a client (4.5.6, 4.8). Testing: `assert.throws(() => e.emit("error",
   ...))` and attach `once(e, "error")` **before** the emit (the 4.2.12 rule). Terms:
   `'error'` event rule, `captureRejections`. Cross-references: 1.6.4, 1.7.3, 4.4.7, 4.5.4,
   4.5.9, 4.5.12, Chapter 4.8 (forward).

4. Listener leaks: the limit warning, `getEventListeners` and cleanup (360). Motivation: a
   listener is a reference from a long-lived object to a short-lived closure; add one per
   request and the emitter keeps every request's data. Intuition: sign-up sheets
   that gain a name per visitor and never lose one. Defines the **listener limit warning**
   (`MaxListenersExceededWarning` at the 11th listener for one event on one emitter,
   once; `setMaxListeners(n)`, `0` or `Infinity` for none; `events.defaultMaxListeners`;
   **a warning, not a limit**; `process.on("warning")`, `--trace-warnings`;
   `events.getEventListeners(emitterOrTarget, name)`; **`AbortSignal` defaults to 0**: no
   warning, the 1.7.9 clinic's leak). Runs: `examples/4.6/leaks.mts` (fact 4): 12 listeners and
   the one warning, the `warning` event's `name`, 30 listeners and the count of warnings, `--trace-warnings`
   (the stack lines through `_addListener`: print three lines), `setMaxListeners`, `0`, the
   `AbortSignal` of Section 1.7.9 with `setMaxListeners(5, signal)`;
   `examples/4.6/leak-memory.mts` (`env -u NODE_OPTIONS`, `--expose-gc`, fact 4): 200
   "requests" each adding a listener that captures 1 MiB: **200 MiB retained against 0** with
   `off`. What-ifs: `once` when the event may never come (the listener waits for ever: the
   `signal` route of 4.6.5); raising the limit to silence the warning (the leak stays: say
   so); **return an unsubscribe function or a `Disposable`** (1.7.7; used in Lab B).
   Common mistake: `on` inside a request handler on a shared emitter; `setMaxListeners(0)`
   as a fix. Trade-off: one listener at start-up that dispatches by id, against a listener
   per request removed in `finally`. Performance: retained memory (fact 4); listener
   lookup per `emit` (not measured). Security: a listener per connection is a denial of
   service with no limit (named; 4.7). Testing: assert `listenerCount` returns to 0 after
   the work (Lab B). Terms: `listener limit warning`. Cross-references: 1.7.5, 1.7.9, 1.9.3,
   Chapter 4.10 (forward: `getEventListeners` as a clue).

5. Awaiting events: `events.once`, `events.on` and `'drain'` (430). Motivation: a callback
   is the wrong shape for "wait for the first X, then continue"; 4.4.4 and 4.5.9 wrote
   `once(stream, "drain")` and promised this chapter. Intuition: leaving a note at the
   door, "wake me for the first ring" (`once`) against "hand me every ring as it comes"
   (`on`). Defines **`events.once(emitter, name, { signal })`** (a promise of the **array**
   of arguments; rejects if `'error'` is emitted meanwhile; removes its listeners; an
   abort rejects `AbortError`) and **`events.on(emitter, name, { signal, close })`** (an
   async iterator over the events, each `[...args]`; **buffers without bound** unless you
   set `highWaterMark`; `break`, a `close` event or an abort ends it and removes the
   listeners; an `'error'` rejects). Runs: `examples/4.6/awaited.mts once` and `on` (fact 5):
   the array result, rejection on `'error'` with no listener left behind, `AbortError`, the
   **missed-events** case (three emits in one tick, one `once` sees one: the docs' caveat),
   the `on` loop's buffered `[1, 2, 3]`, `break`, `close`; `examples/4.6/drain.mts` (fact 5):
   **the write loop that awaits `'drain'`** from 4.4.4 with `once(sink, "drain")`, ten writes, 5
   waits, 0 listeners left, and the failing writable rejecting `once` with its error;
   `examples/4.6/on-buffer.mts` (fact 5): 100,000 events buffered with the default and the
   `highWaterMark` sentence (docs re-read). What-ifs: `once` attached **after** the emit
   waits for ever (the 4.2.12 rule: attach first); two `await once`s in a row can miss an
   event (use `on` or one listener); `once` with `AbortSignal.timeout` (named; 1.7.5).
   Common mistake: `await once(e, "ready")` after `e.emit("ready")`; `for await` over `on`
   with no `signal` or `close` (never ends); using `on` for a fast producer without a mark.
   Trade-off: `once` for one-shot readiness (a server `'listening'`: 4.7), `on` for a bounded
   consumer, plain `on` listeners when the work per event is synchronous. Performance:
   unbounded buffer (fact 5, run). Security: an `on` loop over untrusted events buffers
   them: bound it. Testing: `once` created before the call that emits; an aborted `signal`
   instead of a timeout (no clock). Terms: `events.once`, `events.on`. Cross-references:
   1.6.6, 1.7.5, 4.2.12, 4.4.4, 4.5.9, Chapter 4.7 (forward).

6. `EventTarget`, `AbortSignal` and the bridge to `EventEmitter` (300). Motivation: the web's
   event API and Node's are two classes with the same job; `AbortSignal` is the one you
   hold every day (1.7.5), and `fetch`, `timers/promises` and `events.once` take it.
   Intuition: two plugs for the same socket and a travel adapter (`once`, `on` and
   `addAbortListener` accept both). Defines nothing new in the glossary (`EventTarget`
   is Section 1.7.5's row); teaches the **differences** (a listener gets an `Event`, not
   the arguments; `dispatchEvent` has no `'error'` rule: a throw or a rejection becomes an
   `uncaughtException` on the next tick; `getEventListeners` is the only way to list a
   target's listeners; no hierarchy in Node.js; `AbortSignal` has no `.on`) and the
   **bridge**: `events.once(target, name)`, `events.on`, `events.addAbortListener(signal,
   fn)` (returns a `Disposable`). Runs: `examples/4.6/target.mts` (fact 6): the listener's
   `Event` and `detail`, `once` on a target, a throwing and an async-rejecting listener
   reaching `uncaughtException` after `dispatchEvent` returned `true`, an `error` event with
   no listener (no throw), `addAbortListener`, `instanceof EventTarget` and `typeof
   signal.on`. What-ifs: `NodeEventTarget` (named: docs list `on`, `once` on some Node.js
   objects); `{ once: true }` and `signal` options of `addEventListener` (1.7.5). Common
   mistake: `signal.on("abort", ...)`; assuming a `dispatchEvent` listener's throw reaches the
   dispatcher; adding `abort` listeners in a loop (4.6.4). Trade-off: `EventEmitter` for
   your own in-process events (typed, `'error'` rule); `EventTarget` when an API already
   hands you one. Performance: none. Security: none beyond 4.6.4. Testing: abort first,
   assert `AbortError`. Terms: none (explained in the text). Cross-references: 1.7.5, 1.7.9,
   4.6.4, 4.6.5.

7. `AsyncLocalStorage`: a context that follows the call (430). Motivation: the store wrote
   a line; the log wants the request that caused it; passing `requestId` through nine
   signatures is noise and the ninth forgets it. Intuition: a **name badge pinned on a
   visitor at the door** that every room can read, as against shouting the name down the
   corridor; and thread-local storage, which the docs name as the nearest idea, **except
   that Node.js has one thread and the "thread" is the chain of callbacks**. Defines
   **`AsyncLocalStorage`** (`new AsyncLocalStorage<T>()`; `run(store, fn, ...args)` runs `fn`
   with the store and returns its value; `getStore()` returns it or `undefined`; the store
   follows everything `fn` starts: promises, timers, pool callbacks, stream events) and
   **async context** / **context propagation** (the store attached to the chain of calls
   that began in `run`: **not** the call stack, since the stack is gone after the first
   `await`). Runs: `examples/4.6/propagation.mts` (fact 7): two handlers A and B with
   `Promise.all`, **15 checkpoints** from `await` to a `Transform`'s `transform`, a `for await` in
   `pipeline`, a pool callback and `promisify(setTimeout)`, the table printed once; outside
   `none`; a worker's `getStore()` `undefined`; the `thenable`. The docs' `idSeq` logger
   example is **quoted in one sentence, not run** (4.7 runs `http`). What-ifs: two
   `AsyncLocalStorage` instances are independent (docs); `getStore()` when no context is
   active returns `undefined`, so code that needs one **checks** (Lab A's `requireContext`);
   the React `createContext` of Section 2.5.3 is the comparison (a provider for a subtree
   against a context for a chain of calls: one sentence). Common mistake: reading
   `getStore()` at module load; relying on the context for **authorisation** without
   checking that it is set (a missing context must fail closed: Part 08, named); storing a
   mutable object. Trade-off: explicit parameters for what a function needs to *compute*,
   a context for what it needs to *report* (log lines, trace ids, tenant for audit).
   Performance: 4.6.10. Security: a context set by the framework, not by user input.
   Testing: assert from inside the callback and **after** the call (undefined). Terms:
   `AsyncLocalStorage`, `async context / context propagation`. Cross-references: 1.6.4,
   2.5.3, 4.1.5, 4.1.7, 4.2.3, 4.2.4, 4.4, Chapter 4.8 (forward), Chapter 4.7 (forward).

8. `run` against `enterWith`, and where the context is lost (400). Motivation: the lab
   will set the context at one point and read it in forty places; two failure shapes
   decide whether that is safe: it leaks past where you set it, or it is missing where
   you read it. Intuition: a badge pinned for the length of a visit (`run`) against a badge
   stitched into the visitor's coat that the next visitor wears (`enterWith`). Defines (no
   new row: **`run` against `enterWith`** is the rule in the `AsyncLocalStorage` row's
   text): **`enterWith`** (sets the store for the rest of the current synchronous
   execution and everything after: **Stability 1**) and the three places a context is
   lost: **a listener on a shared emitter** (it runs in the `emit` caller's context: printed
   `B`, then `none`), **a callback queue** (the job runs in the pumper's context; a promise
   queue keeps the caller's) and **a worker thread** (a new thread, a new store); with
   the repairs: `AsyncLocalStorage.bind(fn)` and `snapshot()` (stable v23.11.0 and
   v22.15.0), `AsyncResource.bind` (4.6.9), and the fact that **an `await` in A resumes in A**
   (`await once(em, "e")` printed `A`). Runs: `examples/4.6/run-enter.mts` (fact 8):
   `enterWith` inside an `async` function leaking to the caller and to a later timer;
   `run`'s scoping, nesting and `exit`; `disable`; `examples/4.6/lost-context.mts` (fact 8):
   the emitter case, the three repairs, the two queues, `once`, `EventEmitterAsyncResource`
   (**forward pointer to 4.6.9**); `withScope` in one run with the docs' caveat; the 4.2.4
   promise ("a worker has its own store: not run") is kept by the fact 7 worker line, **cross-reference
   4.2.4**. What-ifs: the docs' `enterWith` example in an emitter listener; `exit(fn)` for
   code that must **not** see the context (a background job started from a request: named).
   Common mistake: `enterWith` in a middleware; a listener that expects the registering
   request's context; a long-lived timer started inside a request that keeps the context
   alive (and its store) for as long as it lives (not measured). Trade-off: `run` always;
   `enterWith` only at the top of a process you own (a CLI's `main`), and the book
   will not show it for a request. Performance: none. Security: **a leaked context is
   another user's request id (or tenant) on your log line**: say it plainly (the lab test
   catches the leak, fact 8's mutant). Testing: assert the context is gone **after** the
   call; interleave two. Terms: none new. Cross-references: 4.1.7, 4.2.4, 4.6.5, 4.6.7,
   4.6.9, Chapter 4.9 (forward: children).

9. `AsyncResource`, queues and the legacy `async_hooks` layer (400). Motivation: a
   connection pool or a worker pool takes work from one request and runs it later for
   another; the context must travel with the **job**, and the older API for that is also the
   one the docs now tell you to leave. Intuition: a luggage tag tied to the job
   (`AsyncResource`) against a loudspeaker that announces every arrival in the building
   (`createHook`). Defines **`AsyncResource`** (an object that stands for one unit of async
   work; `new AsyncResource(type)` captures the creator's context; `runInAsyncScope(fn,
   thisArg, ...args)` runs `fn` in it; `AsyncResource.bind(fn)`; `emitDestroy()`;
   `EventEmitterAsyncResource` makes an emitter's listeners run in the context it was created in),
   and **`async_hooks`** as a status (the module is Stability 1 with "migrate away";
   `executionAsyncId`, `triggerAsyncId`, `createHook({ init, before, after, destroy,
   promiseResolve })`; **a hook runs on every resource's creation, so it is a cost on
   everything (4.6.10), a throw in it kills the process, and promise tracking is off by
   default**). `diagnostics_channel` (**one paragraph**: named channels a library publishes
   to and a tool subscribes to, `hasSubscribers`, stable; `tracingChannel` stable
   v26.8.0; the built-in HTTP channels: 4.7; named, one short run). Runs:
   `examples/4.6/pool.mts` (fact 8, 9): a 12-line callback pool (the shape of 4.2.9's queue)
   whose job prints the id of the context it ran in, without and with `AsyncResource`
   (`new AsyncResource("Job")`, `res.runInAsyncScope`); **`EventEmitterAsyncResource`** (fact
   8); `examples/4.6/hooks.mts` (fact 9): `executionAsyncId`/`triggerAsyncId` in an ES
   module (print only that promise callbacks get no ids and that `executionAsyncResource()`
   of a timer is a `Timeout`; **no numeric ids**), `createHook` counting `init` types
   (`FSREQCALLBACK=1 PROMISE=8 Timeout=1`: a count that varies), the **throwing hook** exiting 1 with the
   `uncaughtException` listener skipped; `examples/4.6/channel.mts` (fact 9): `channel`,
   `hasSubscribers`, `publish`, `subscribe`, a throwing subscriber. What-ifs: the docs'
   `WorkerPoolTaskInfo` example (quoted as the pattern; **the book's pool is the 12-line
   one**); `AsyncLocalStorage.snapshot()` as the lighter way (docs: "can replace the use of
   AsyncResource for simple async context tracking"); `process.getActiveResourcesInfo()` (the
   docs' other alternative; 4.1.4 and 4.10). Common mistake: `createHook` for tracking a
   request (use `AsyncLocalStorage`); `console.log` inside a hook (the docs: infinite
   recursion; **docs only unless run**); not calling `emitDestroy`. Trade-off: `snapshot()` or
   `bind` for a function you hold; `AsyncResource` when you build a pool or a queue that
   many callers share. Performance: a hook roughly four times the no-context loop (4.6.10,
   a sample). Security: `executionAsyncResource` exposes internal objects (docs name it
   as unsafe; named). Testing: put a request through the pool and assert its own id.
   Terms: `AsyncResource`, `async_hooks` (legacy), `diagnostics_channel` (one row, named).
   Cross-references: 4.1.4, 4.2.9, 4.4, 4.6.7, 4.6.8, 4.6.10, Chapter 4.7 (forward),
   Chapter 4.10 (forward).

10. What a context costs, and the request-id log line (340). Motivation: "is it safe to wrap
    every request?" needs a number from this machine, and the point of the context, a
    log line that names the request, needs one small, honest example. Intuition: the price
    of the badge (a few hundred nanoseconds in a loop of tiny calls) against the price of the
    request. Defines nothing new in the glossary. Runs: `examples/4.6/cost.mts` (fact 10, `env
    -u NODE_OPTIONS`): per-call times for no context, `run`, `run` plus `getStore`, an
    enabled hook, and the two implementations (`--no-async-context-frame`), **one saved
    run printed, three runs' range stated**, the observed stack line naming the
    implementation (`impl.mts`) and the docs' flag text (cli page, read); `examples/4.6/
    request-log.mts`: a ten-line `log(message)` that adds `requestId` from the context,
    **two simulated requests** (plain async functions, **not `http`: Chapter 4.7**) calling the
    same three layers with interleaved sleeps: every line carries its own id, then the same
    code without a context printing `-`; `randomUUID` for ids (named from `node:crypto`). The
    point: **4.8 owns the logger**; this is the ten-line stand-in. What-ifs: `name` and
    `defaultValue` options (v24.0.0; named, one run line from fact 7); a **single** shared
    store object mutated per request (the shape of the mistake: named). Common mistake: wrapping
    only the HTTP layer and calling the store from a timer (no context there; Lab B reports
    `requestId: undefined`: **and the log line says `-`, not a guess**); benchmarking an empty
    function and reading the ratio as a cost for a request. Trade-off: one `run` per request
    at the edge; never per function. Performance: **no claim about a request**: the numbers
    are for a loop of `async` functions with three `await`s on one machine; compare with your own
    handler (4.10 owns profiling). Security: do not put a token or a body in the context;
    ids and tenant only (3.11.5). Testing: **never assert a duration**; assert the ids.
    Terms: none. Cross-references: 1.9.6, 3.11.5, 4.6.7, 4.6.9, Chapter 4.8 (forward),
    Chapter 4.10 (forward).

11. Guided lab A: the request context (380). Files (fact 11): create
    `server/src/context/request-context.mts`, `server/test/fixtures/context-worker.mts`,
    `server/test/request-context.test.mts` (6). Step 1 the module: `RequestContext`,
    `MissingContextError`, one `AsyncLocalStorage`, `withContext` (**the frozen copy and
    why**: the store is shared by every continuation), `getContext`, `requireContext`,
    `bindContext` (the code printed in full, with imports and the `// file:` title). Step 2
    the six tests (fact 11), **how they avoid flakiness** (no clock: `sleep((n + i) % 3)`
    only interleaves; every worker awaited on its `'message'`/`'error'` with `{ timeout:
    30_000 }`; no port; no file written). Step 3 the mutant run: `enterWith` in place of
    `run` fails **one** test and **the interleaved test still passes**: print both
    (saved: `probe-lab-a.sh`), say what that teaches (test for the leak). Checkpoint:
    `npm test` **374** (368 + 6), `npm run typecheck` exit 0, `node --test server/test/`
    **68**. Pitfalls: `getContext()` returns `undefined` in a timer started outside a request;
    a module-level `const ctx = getContext()` runs once at load; a worker needs its own
    `withContext`. Honest notes: the context is **not** an authorisation check; `tenantId` is
    carried for logs and audit, and every query still takes the tenant as an argument
    (Part 06). Saved: `probe-lab-a.sh` (the test file twice, the mutant once, `npm test`
    once, counts printed).

12. Guided lab B: typed server events around the file store (400). Files (fact 11): create
    `server/src/events/server-events.mts`, `server/test/server-events.test.mts` (6). **No earlier
    file is edited.** Step 1 `ServerEventMap` and `ServerEvents extends EventEmitter<
    ServerEventMap>` with `captureRejections: true` per instance (**why per instance, not
    global**), `subscribe` returning a `Disposable`, and the **typing check**: a wrong event
    name or payload is a compile error (a saved `tsc` failure with the exact message; the
    writer produces it from a scratch line). Step 2 `withEvents(store, events)`: a **decorator**
    over `OrderStore` (4.5.12) that emits after `put` resolves with the `ref` and the
    **request id from the context**, so a listener registered once at start-up logs the
    request that caused the write (**the listener runs in the emitter's caller's context:
    4.6.8, here it is the behaviour we want**); no `'error'` listener is added by default
    (a test shows the throw). Step 3 the six tests (fact 11); the **twenty concurrent puts**
    test goes through the real store and its serial promise chain; **how they avoid
    flakiness**: `once(events, "error")` created before the emit, `listenerCount` not
    timing, folders removed in `finally`, `{ timeout: 30_000 }`. Step 4 a short shell
    session (`examples/4.6/lab-b-demo.mts`, run with `node`): 3 requests, a store folder in
    `os.tmpdir()`, the listener printing `request-id ref`. Mutant: `super()` without
    `captureRejections` fails **one** test (print the failure). Checkpoint: `npm test`
    **380**, typecheck exit 0, `node --test server/test/` **74**, three runs identical (prototype 380
    of 380 twice, 15.3 and 15.5 s). Honest notes: the emitter is **in process and
    synchronous**: a crash between the `put` and the `emit` loses the event, and a listener that
    is slow slows the `put` (a durable queue and the outbox are Part 07); `withEvents` emits
    only for `put`, not for `compact`; an event name `order.stored` (the Part plan's
    `order.created` needs a store that can tell a new ref from a replaced one; this one
    cannot without a read: **deviation 3**). Pitfalls: a listener that throws stops later
    listeners (4.6.2) and fails the `put`'s caller; `subscribe` without disposing; the context
    is read at **emit** time. Saved: `probe-lab-b.sh`.

13. Common mistakes and debugging clinic (220). Four cases, each: broken code, symptom,
    diagnosis with a real run, fix: (a) **an `async` listener without `captureRejections`**
    (a rejection becomes an unhandled rejection: exit 1 with the listener's stack, nowhere
    near `emit`; fix: capture, or catch inside; fact 3); (b) **a listener per request on a
    shared emitter** (the `MaxListenersExceededWarning` and 200 MiB retained; diagnosed
    with `getEventListeners` and `--trace-warnings`; fix `off` in `finally` or a
    `Disposable`; fact 4); (c) **the request id that is `undefined` in a log line** after a
    callback queue (diagnosis by the docs' own method: log `getStore()` after each
    suspect call; fix `bindContext`; fact 8); (d) **`enterWith` leaking** into the next
    request or the caller (a request id of the previous visitor on a log line; fix
    `run`; fact 8). Optional fifth if words allow: two `await once` in a row missing an event
    (fact 5). Every case run into `examples/4.6/clinic/` with saved output. No new terms.

14. Exercises (130). Six, three tiers, each with a check: guided (1: `nextEvent(emitter,
    name, { signal })` over `once` that **leaves no listener behind** on resolve, reject
    and abort; assert `listenerCount` 0 in all three; 2: `onceTyped` / `subscribeOnce`
    on `ServerEvents` returning a `Disposable` and a test that dropping it removes the
    listener), independent (3: `extendContext(fields, fn)` that nests a **child context**
    (`spanId`) over the current one without mutating it, tested with two concurrent
    requests; 4: `contextQueue(limit)`, a callback queue that **runs each job in its
    submitter's context** with `AsyncResource` or `snapshot`, tested against a queue that does
    not), challenge (5: `eventsToStream(emitter, name, { signal, highWaterMark })` returning
    a `Readable` that **pauses the source** when the stream's buffer is full, using
    `on` with water marks or `'drain'`, and a test with a fast emitter that asserts a bounded
    buffer (counts, no clock); 6: a request log `logger(sink)` that adds `requestId` and
    `tenantId` from the context, **redacts a `token` field** and is tested with 100
    concurrent requests through the lab store events: assert every line's id, no
    duration). Solutions in the Answer Key (4.6.16). Files in `examples/4.6/exercises/` and
    `examples/4.6/solutions/` with saved outputs. No exercise opens a port.

15. Interview (10) and quiz (9) (290). Questions only (as 4.4.14 and 4.5.15): interview, one
    follow-up each: (1) is `emit` synchronous or asynchronous and what follows from it;
    (2) what happens when no `'error'` listener exists, and what `captureRejections` adds; (3)
    how would you find a listener leak, and why does `setMaxListeners(0)` not fix it; (4) `once`
    against `on`, and the missed-event trap; (5) how does `AsyncLocalStorage` know which request
    a line belongs to; (6) where does an `AsyncLocalStorage` context get lost and how do you
    repair each; (7) `run` against `enterWith`; (8) what does a context cost and how would
    you check it for your service; (9) what is `AsyncResource` for, and why does the docs'
    `async_hooks` page tell you to migrate away; (10) how would you design request-id
    logging across a worker pool, a queue and a cron job. Quiz 9 (answers in 4.6.16 only): code
    reading (what order do these listeners run in), a return value of `emit`, the exit code of
    an `async` listener that throws, a `listenerCount` after `once`, the warning's trigger
    number, the id a listener prints when registered in A and emitted from B, the id a
    `await once` continuation prints, whether a worker sees the context, a version question
    (`enterWith` and `async_hooks` stability). `::: interview` marks the points
    interviewers probe.

16. Summary, cheat sheet, answer key (850). Summary paragraph; a one-page cheat sheet as a
    code block (emitter rules; the `'error'` rule and `captureRejections`; the leak
    warning; `once`/`on`; `run`, `getStore`, `bind`, `snapshot`; where context is lost and the
    repair; what is stable and what is not), further reading with each URL marked fetched
    or not fetched, then the Answer Key: quiz answers with sections, the six exercise
    solutions (**printed in full, as the 4.4 and 4.5 reviews required**; code in files,
    the key shows commands and saved results), interview notes as short paragraphs. Further
    reading (official docs only): `https://nodejs.org/api/events.html`,
    `https://nodejs.org/api/async_context.html`, `https://nodejs.org/api/async_hooks.html`,
    `https://nodejs.org/api/diagnostics_channel.html` (**all fetched 2026-12-21 as the full
    JSON pages**), `https://nodejs.org/api/cli.html` (**fetched: `--no-async-context-frame`
    only**), `https://nodejs.org/api/worker_threads.html` (**not fetched; 4.2**),
    `https://nodejs.org/api/http.html` (**not fetched; 4.7**). Glossary rows are written by
    each section's session, not here.

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.6): `EventEmitter` (`on`,
`once`, `off`, `emit`), the `'error'` event rule, listener limit warning, `events.once`,
`events.on`, `captureRejections`; `AsyncLocalStorage` (`run`, `getStore`, `enterWith`),
async context and context propagation; `async_hooks` and `AsyncResource`,
`diagnostics_channel` (named).

Term amendments to the Part plan table (taught here and nowhere else in Part 04; recorded
in decisions.md): `EventEmitter` is one row (`on`, `once`, `off`, `prependListener`,
`emit`); `enterWith` is explained in the `AsyncLocalStorage` row (the Part plan lists it
in the row's parenthesis) and **`run` against `enterWith`** is not a row of its own;
`events.once` and `events.on` are **one row each**; `diagnostics_channel` gets a row
because the paragraph defines `hasSubscribers` and `publish`, although the Part plan says
"named". Explained inside rows above, not rows of their own: `prependListener`,
`errorMonitor`, `ERR_UNHANDLED_ERROR`, `MaxListenersExceededWarning`, `getEventListeners`,
`addAbortListener`, `AsyncLocalStorage.bind` and `snapshot`, `EventEmitterAsyncResource`,
`AsyncContextFrame` (one clause, observed), `Disposable` subscription (1.7.7),
`runInAsyncScope`. Named only, never defined (their owner is later): `http.Server`,
`IncomingMessage`, sockets (4.7), structured logging, log fields, the correlation id,
redaction (4.8), `child_process` (4.9), heap snapshots, `getActiveResourcesInfo` (4.10),
`SIGTERM` (4.11), request context in NestJS (Chapter 5.6), a durable queue, an outbox
(Part 07), OpenTelemetry (not claimed), `domain`.

Existing glossary rows relied on (grep on 2026-12-21; **re-check before writing**):
`EventTarget and addEventListener` (1.7.5; the row says nothing of `getEventListeners`),
`AbortSignal` and `cancellation` (1.7.5), `closure` (1.1.5), `memory leak` (1.9.3),
`microtask; microtask queue` (1.6.2), `unhandled rejection` (1.6.4), `async iterable`
(1.6.6), `for await...of` (1.6.6), `explicit resource management; using` and
`Symbol.dispose` (1.7.7), `event loop phase` (4.1.5), `process.nextTick` (4.1.7),
`libuv thread pool` (4.2.3), `Node.js stream` (4.4.2), `backpressure (Node stream sense)`,
`highWaterMark`, `pipeline` (4.4), `EPIPE` (4.5.9), `FileHandle` (4.5.3), `tenant` (3.8.10),
`NODE_OPTIONS` sentence (4.2.1). The glossary has **no** row for `EventEmitter`,
`AsyncLocalStorage`, `AsyncResource` or `diagnostics_channel` (grep on 2026-12-21 found
only `EventTarget` 1.7.5, `external store` 2.9.3 "notify listeners" and the 4.4 and 4.5
streams rows that say "has `.on`").

Glossary rows to add (one per owned term, sorted, in the section that defines it):
`EventEmitter` (4.6.2); `'error'` event rule, `captureRejections` (4.6.3); `listener
limit warning (MaxListenersExceededWarning)` (4.6.4); `events.once`, `events.on` (4.6.5);
`AsyncLocalStorage`, `async context / context propagation` (4.6.7); `AsyncResource`,
`async_hooks`, `diagnostics_channel` (4.6.9). **11 rows.** Existing rows touched: none
edited.

Cross-references (defined elsewhere, not redefined): microtasks 1.6.2; promises, unhandled
rejection 1.6.4; async iterators 1.6.6; `EventTarget`, `AbortSignal` 1.7.5; `using` 1.7.7;
`getEventListeners` first named 1.7.9; memory leak 1.9.3; the typed `EventBus` 1.11.4 to
1.11.9; React context 2.5.3 (one sentence); tenant 3.8.10; secrets 3.11.5; the loop phases
and `nextTick` 4.1.5, 4.1.7; the pool and worker state 4.2.3, 4.2.4, 4.2.9, 4.2.12;
`'drain'` 4.4.4; `'error'` and `pipeline` 4.4.7; `fs.watch` 4.5.8; stdout and `EPIPE`
4.5.9; the store 4.5.12; `node:test` 1.1.7. Forward references only (one plain sentence,
"Chapter"): 4.7, 4.8, 4.9, 4.10, 4.11, 5.6, Part 07.

## Lab

Part plan row 4.6 is followed with the deviations below. `acme-orders` after 4.6 (no new
dependency; `package-lock.json`, `package.json`, `README.md` unchanged; nothing under `web/`
or `web-next/` changes; **no earlier file is edited**; the existing test glob and `tsc -p
server` already cover `server/`; `server/test/fixtures/` gets one helper, which the glob
`**/*.test.*` does not run):

Lab A (4.6.11): creates `server/src/context/request-context.mts`,
`server/test/fixtures/context-worker.mts`, `server/test/request-context.test.mts` (6). Test
count after: **374** (368 + 6); `node --test server/test/` 68.

Lab B (4.6.12): creates `server/src/events/server-events.mts`,
`server/test/server-events.test.mts` (6). Test count after: **380** (prototype: 380 of 380
twice, 15.3 and 15.5 s, `npm run typecheck` exit 0, `node --test server/test/` 74). **The
prototype's files are in the scratch copy and are not copied into the repo**: the section
writers write the lab files afresh into `acme-orders/server/`, re-run, and replace any figure
that differs. The Part plan's formula was superseded by the real baseline 368 after 4.5.

Must already exist (inspected 2026-12-21; all true): `server/tsconfig.json` including `src`,
`test` and `bin`; `OrderStore` and `openOrderStore` exported from
`server/src/store/file-store.mts` (a `put`, `get`, `compact`, `close`, `size`, `logSize`,
`repairedTail`, `AsyncDisposable`; `put` and `compact` go through one promise chain);
`SupplierOrder` exported from `"acme-orders"`; `@types/node` 26.6.6 with the generic
`EventEmitter<T extends EventMap<T>>`; Node runs `.mts` files directly, in a `Worker` too (the
price pool's worker); the repo's `tsconfig.json` has `erasableSyntaxOnly` (no enums or
parameter properties; `class ServerEvents extends EventEmitter<ServerEventMap>` needs
neither); `import-run.mts` and `bin/import-orders.mts` stay untouched (the command does not
emit events; Chapter 4.8 wires the logger).

Examples (`examples/4.6/`, none imports `acme-orders`; each with saved `*-output.txt`
and `-output-run1.txt` where a number varies): `basics.mts`, `builtin.mts`, `errors.mts`
(modes), `stdout-error.mts`, `leaks.mts`, `leak-memory.mts` (`env -u NODE_OPTIONS`,
`--expose-gc`), `awaited.mts` (modes `once`, `on`), `drain.mts`, `on-buffer.mts`, `target.mts`,
`propagation.mts`, `run-enter.mts`, `lost-context.mts`, `pool.mts`, `hooks.mts` (modes),
`channel.mts`, `cost.mts` (`env -u NODE_OPTIONS`, modes, `--no-async-context-frame`),
`impl.mts`, `request-log.mts`, `lab-b-demo.mts`, `clinic/`, `exercises/`, `solutions/`, and
one `probe-*.sh` per section. Ports: none; **3651 to 3654 reserved, unused**. Every script
runs under `timeout`; crash modes print the exit code from `PIPESTATUS`.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (nine core sections, two labs, clinic, exercises, one
   questions file, one answers file); `diagnostics_channel` is one paragraph in 4.6.9;
   `AsyncResource` and the `async_hooks` status share 4.6.9; the `EventTarget` bridge is its
   own short section (4.6.6).
2. **The typed emitter is a subclass of Node's `EventEmitter`, not a wrapper over the core
   `EventBus`.** The Part plan says "a typed event emitter over the core event bus". The core bus
   (Section 1.11.9) is a different class with its own contract (no `'error'` rule, no
   `once`, no leak warning); wrapping it would hide the rules this chapter teaches. The lab
   type-checks the event names and payloads with `EventEmitter<ServerEventMap>` and
   says so in one sentence in 4.6.12.
3. **The event is `order.stored`, not `order.created`.** The store is a last-line-wins
   log; `put` cannot tell a new ref from a replaced one without a read, so "created" would
   be a claim the code cannot back. `withEvents` is a **decorator** over `OrderStore`, so no
   4.5 file is edited.
4. **The Part plan says the context "survives EventEmitter callbacks"**; the runs show a
   listener sees the **emit caller's** context, not the registrant's (fact 8). The lab tests
   both the case that works (a listener registered once at start-up reports the request
   that called `put`) and the case that does not (a callback queue), and 4.6.8 says
   plainly which is which.
5. **No HTTP in this chapter.** The Part plan's "request context" is simulated with
   plain functions; 4.7 wires `withContext` into `http.createServer` and runs the context
   across the handler and `req.on("data")` (named in 4.6.7, 4.6.10).
6. **Worker proof by fixture**, not by the price pool: a six-line fixture reports
   `getContext()`; the price pool is untouched (4.2.4's "not run" is kept here by the
   chapter's worker runs).
7. **Observed-only statements** (not in the docs pages read): `AsyncLocalStorage` on 26.14.0
   is the `AsyncContextFrame` implementation (the docs name the flag, not the class);
   `executionAsyncId()` in an ES module's top level is 0; a hook that throws skips
   `uncaughtException` listeners (the docs say so: read, run); the per-call times; the
   `enterWith` leak into a later timer; the `on` default buffer of 100,000 events. Each says
   "observed on 26.14.0".
8. **Budget 5,920 words, under the Part plan's 6,400**, with the answer key at 850 (the
   4.4 and 4.5 reviews grew the key by 500 to 800 words: plan for that).
9. **Test baseline 368, not 306 + n** (as 4.2 to 4.5 recorded). After 4.6: **380**.

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.5.
- Lab pieces: `request-context.mts` (Lab A, 6 tests); `server-events.mts` (Lab B, 6
  tests); counts 374 and 380; no earlier file edited; one worker fixture.
- Tests assert shapes (ids, counts, error names, listener counts), never a duration; every
  `once` that watches an emit is created **before** the emit (4.2.12); a worker or any
  test that can hang carries `{ timeout: 30_000 }`; no `EACCES`-style root dependence.
- `ServerEvents` sets `captureRejections` per instance, adds no default `'error'` listener
  and returns `Disposable` subscriptions.
- `withContext` stores a frozen copy and uses `run` only; **`enterWith` is taught as the
  thing to avoid, with its Stability 1 status**.
- Memory and per-call probes run with `env -u NODE_OPTIONS`; timings are samples, one saved
  run printed and the range of three stated; **no claim about a request's cost**.
- The docs for this chapter are fetched as the full `.json` pages (not summarised): quotes
  can be checked in the saved text.

## Versions

Rows of course/versions.md the `::: version` box uses (4.6.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6, tsx
4.23.15 (`npm test` only). New values taken from runs and the docs, to be added by the
4.6.1 writer as a "Runtime facts checked locally (Chapter 4.6, 2026-12-21, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it:
`AsyncLocalStorage` implementation (the stack line of `als.run`, `examples/4.6/impl.mts`
with and without `--no-async-context-frame`) and the flag's docs text (added v24.0.0,
`cli.html`); `AsyncLocalStorage` stable since v16.4.0, `name` and `defaultValue` options
v24.0.0, `bind` and `snapshot` stable v23.11.0 and v22.15.0, `withScope` added v25.9.0
(Stability 1), `enterWith`, `exit`, `disable` Stability 1 (docs `async_context.html`);
`async_hooks` Stability 1 with "migrate away" (docs `async_hooks.html`); `captureRejections`
and `Symbol.for("nodejs.rejection")` no longer experimental v17.4.0 and v16.14.0 (docs
`events.html`); `events.on` options `close`, `highWaterMark`, `lowWaterMark` v20.0.0,
v22.0.0 and v20.13.0 (docs); `events.once` `signal` v15.0.0 (docs); `EventEmitterAsyncResource`
added v17.4.0 and v16.14.0 (docs); `diagnostics_channel` stable v19.2.0 and v18.13.0,
`tracingChannel` stable v26.8.0, `boundedChannel` added v26.1.0 Stability 1 (docs
`diagnostics_channel.html`); `EventEmitter.defaultMaxListeners` 10 and
`getMaxListeners(abortSignal)` 0 (`node -p "require('node:events').defaultMaxListeners"`
and the `AbortSignal` probe). No new tool is installed.

Version-sensitive facts to flag with `::: version`: the `AsyncContextFrame` default
(4.6.1, 4.6.10: observed); `enterWith`, `exit`, `disable`, `withScope` Stability 1 (4.6.1,
4.6.8); `async_hooks` Stability 1 (4.6.9); `captureRejections` stable since v17.4.0
(4.6.3); the `executionAsyncId` ESM-against-docs difference (4.6.9: observed);
`tracingChannel` stable v26.8.0 and `boundedChannel` experimental (4.6.9); `events.on`
water marks (4.6.5); `AbortSignal`'s default of 0 listeners (4.6.4).

## Docs

Fetched 2026-12-21 through the egress proxy with `curl` as the **full `.json` pages**
(`https://nodejs.org/docs/latest-v26.x/api/<name>.json`; the HTML pages show "Node.js
v26.15.1"): **not through a summariser**, so quotes are exact; the writers re-fetch and
quote from the page they read, and convert the JSON to text with a small script
(descriptions with HTML tags removed; **static methods are under `classMethods` and
constructors under `ctors`**: the plan author's first conversion missed them).

- `events.json` (138,720 characters, Stability 2 - Stable): read in the converted text:
  "Passing arguments and `this`", "Asynchronous vs. synchronous", "Error events", "Capture
  rejections of promises", the `EventTarget` and `Event` API (DOM against Node, error
  handling), `emitter.emit`, `on`, `once`, `prependListener`, `setMaxListeners`,
  `rawListeners`, `EventEmitterAsyncResource`, `getEventListeners`, `getMaxListeners`,
  `events.once` with "Caveats when awaiting multiple events", `events.on`,
  `setMaxListeners`, `addAbortListener`, `defaultMaxListeners`, `errorMonitor`,
  `captureRejections`. **Not read**: `'newListener'`/`'removeListener'` bodies,
  `NodeEventTarget` methods, `events.listenerCount`, the `events.on` option text beyond
  the History row.
- `async_context.json` (51,676, Stability 2): read **whole** (the converted text): the
  introduction, the `AsyncLocalStorage` class with every method and its stability, the
  context-loss troubleshooting text, `snapshot` and `bind`, `withScope` and `RunScope`,
  `AsyncResource` (including the Worker-pool and `EventEmitter` integration examples).
- `async_hooks.json` (49,038, Stability 1 with "migrate away"): read the stability text,
  terminology, overview, promise execution tracking, the throw-handling and printing
  sections. **Not read**: the `init` `type` and `triggerAsyncId` tables, `executionAsyncResource`
  examples.
- `diagnostics_channel.json` (144,778, Stability 2): read the introduction, `channel`,
  `hasSubscribers`, `subscribe`, `unsubscribe`, `tracingChannel` and `boundedChannel` with
  their History rows and the heading list of built-in channels. **Not read**: the
  `TracingChannel` event bodies and every built-in channel's payload.
- `cli.json` (267,480): **only** `--no-async-context-frame` (added v24.0.0).
- **Not fetched**: `worker_threads.html` (4.2), `http.html` (4.7), `process.html` for
  `'warning'` (the run shows the event; 4.5 read the page for other events), `stream.html`
  (4.4), `timers.html`, `util.html`, the libuv documentation (blocked).

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.5.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in the plan is one session's observation. Run
  each example into a saved file and print what the run printed. If a fact does not
  reproduce, say what the run showed and record it in the progress log. Counts that vary
  (the `createHook` type counts, the per-call times, `arrayBuffers`) are **samples**: print
  one saved run and say which numbers vary; **print no async id**.
- **`NODE_OPTIONS` first**: `echo "$NODE_OPTIONS"`; memory and per-call probes as `env -u
  NODE_OPTIONS`; `timeout 60` on every run. Never `pkill`; bounded waits; no bare `wait`; kill
  children you started by pid. Crash modes: `2>&1 | head -n 12`, the exit code from
  `PIPESTATUS`.
- **No unmeasured claims.** No "`AsyncLocalStorage` is slow", "hooks are slow" (print the
  measured loop numbers and the scope), "emit is fast", "ALS has no cost in a request",
  "the old implementation is three times slower" (state the two saved numbers and let the
  arithmetic stand). Where the plan says "not run" or "not measured", say so.
- **Docs quotes**: re-read the docs page section for each quote (Docs lists what was not
  read); paraphrase in your own words; the `AsyncContextFrame` default, the ESM
  `executionAsyncId` of 0, the hook-throw behaviour as run, the `enterWith` leak and the `on`
  default buffer are **observed**.
- **State a cause as fact only when a saved run shows it**: "a listener runs in the emit
  caller's context" is the docs' sentence (`AsyncResource` integration) plus the printed `B`;
  "the new implementation is why it is faster" is **not shown** (a flag changes both the
  implementation and the numbers: say "with the flag the same loop took ..."); "the
  context was lost because the queue runs the job from `pump`" fits the run, say "fits".
- **Time and order words**: a promise continuation resumes in its own context; a callback
  runs in the context of whoever calls it. Use those two sentences, not "ALS follows the
  event loop".
- **Do not recommend `pipeline` with a function as its first argument** (4.5 review F-10:
  a later stage that throws can hang it; the cause is not known). Use `pipeline(readable,
  ...)`.
- **`'drain'`, `EPIPE` and the unhandled `'error'`** are promised by 4.4.4, 4.5.4, 4.5.9 and
  4.5.12: 4.6.3 and 4.6.5 run them and **cross-reference the section that first met each**.
- **Descriptor counts** (if any): the fresh-process baseline is 20 (4.5 review F-3); print a
  difference. **A stream or watcher created with no `'error'` listener ready is the bug,
  not the fix.**
- Pasted blocks equal saved output line for line; the `$ node examples/4.6/x.mts` line is
  the convention; lines that vary are named in the text. Examples do not import
  `acme-orders`. Lab code imports the core only through `"acme-orders"`; **lab tests import
  `../src/...` relatively like the existing server tests** (4.5 convention; `#lib/*` is not
  used in `server/`); every code block carries a `// file:` line and is byte-identical to the
  file; **tests carry no durations**; every test that waits on a worker, a file or a promise
  that can hang carries `{ timeout: 30_000 }`; every `once(...)` or `assert.rejects` that
  watches a call's outcome is attached **before** the call (4.2.12); temporary folders
  removed in `finally`.
- Tests assert ids, counts, error names and listener counts; never an exact time.
  `listenerCount(...) === 0` after the work is the leak assertion.
- Do not teach: HTTP and sockets (4.7), the logger, log levels, redaction as policy and the
  correlation id (4.8), `child_process` (4.9), heap snapshots and profiling (4.10), signals and
  shutdown (4.11), path traversal, authorisation and injection (Part 08), a durable queue,
  an outbox and sagas (Part 07), React context beyond one sentence (2.5).
- `check-refs`: forward references to Chapters 4.7 to 4.11, 5.6 and Part 07 are expected
  (use "Chapter", not "Section"); the section numbers 4.6.1 to 4.6.16 are written in this
  chapter and resolve; 4.1 to 4.5 are closed: do not edit them (4.2.4's "AsyncLocalStorage ...
  not run" is kept by 4.6.7's worker line; 4.4.4's, 4.5.8's and 4.5.9's "Chapter 4.6"
  pointers by 4.6.5, 4.6.2 and 4.6.3).
- Glossary: update `course/glossary.md` in each section's session, sorted; the rows above.
  The first section writer adds the runtime-facts block to `course/versions.md`; no other
  section edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter
  hard cap is 7,000 prose words. Wrap prose at 88 columns. Code lines at most 90
  characters (shell included). At most 25% bullets and tables per teaching section; the
  cheat sheet is a code block.

## Risks

- **A context-flow difference between implementations** (facts 7, 10): Node.js 26.14.0
  uses `AsyncContextFrame` by default; `--no-async-context-frame` restores the
  `async_hooks`-based one, and the docs say the previous model is "retained ... for cases
  where the context flow may differ". The book runs the default; **the 15 checkpoints are
  re-run once under the flag by the 4.6.7 writer and the result printed either way** (not
  run in the plan: the cost probe ran only `run` and `getStore`). A future version may
  change the default: flagged `::: version`.
- **Sampled timings** (fact 10): the per-call times vary by run and machine (the base
  255 to 342 ns across three runs); the book prints one saved run, the range and the scope;
  no test asserts a duration; the claim is "a few hundred nanoseconds per `run` in a loop of
  tiny calls on this machine", not a cost for a request.
- **Crash-mode examples** (facts 3, 9): an unhandled `'error'`, a rejecting listener and a
  throwing hook end the process; each runs behind a mode argument with `2>&1 | head` and the
  exit code from `PIPESTATUS`; the output includes file paths of the scratchpad: **the
  writer runs from the repository root** so paths print as `file:///.../examples/4.6/...`
  (4.5.4 convention for stack lines: show three lines, not the stack).
- **The `async_hooks` ids** (fact 9): the ESM top level printed 0 where the docs' CommonJS
  example prints 1; ids vary by run: print none, state the difference.
- **`captureRejections` plus no `'error'` listener** (fact 3) is a crash, not a safe default:
  the lab adds none and the test asserts the throw; **the lab's `ServerEvents` is a
  library-level class, and 4.8 decides the process-level policy.**
- **The leak-memory sample** (fact 4): `arrayBuffers` after `gc()` is 200 MiB in the
  prototype; any run prints "about 200 MiB against 0"; a different collector timing could
  show less (the writer runs twice).
- **Worker start-up on a loaded machine**: the Lab A worker test waits on `'message'` with
  a 30 s timeout; no duration is asserted; Windows not run.
- **The `ServerEvents.subscribe` typing** (fact 11): the generic overloads of
  `EventEmitter<T>` needed one cast in the prototype; if the writer finds a cast-free form
  that type-checks, print that instead; if not, the book says why the cast is there.
- **Scratch-copy artefact**: a copy of `acme-orders` without `web-next/node_modules` fails
  5 unrelated tests; the writers use the repo itself.
- **Test duration**: `npm test` 15.3 to 18.2 s (4.5: about 15 s); the two new test files
  add under 1 s (the worker test 50 ms); no concern.
- **The word budget** (5,920) holds only if 4.6.2 and 4.6.8 do not grow: 4.6.2 carries the
  emitter rules, the built-in list and the core-bus remark; 4.6.8 carries `enterWith`, three
  loss cases and the repairs; the trim order above names what goes first.
