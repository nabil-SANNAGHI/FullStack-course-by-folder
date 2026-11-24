# Chapter 2.6 Plan — Server State & Data Fetching

Status: approved (automatic, 2026-11-23)

Written 2026-11-23. Binding for sections 2.6.1-2.6.13. Follows course/plans/part-02.md
(term ownership section 3, allowed-before-taught section 4, toolchain section 5, lab arc
section 6 row 2.6, budget section 7) and course/decisions.md (default anatomy mapping;
fully automatic mode, 2026-11-18; "Examples must not import acme-orders code" and
"Planning rules from the Chapter 2.2 review", 2026-11-19; "Section budgets are ceilings
from Chapter 2.4", 2026-11-19; solutions in examples/2.6/solutions/; compiler errors
from examples/2.6/broken/; happy-dom registered before react-dom is loaded, Chapter 2.3
plan). Lab additions beyond the Part plan's file list are listed in section 3 and logged
in course/decisions.md; they are additive and do not change the lab arc.

## 1. Sections

Files live in book/02-react/. Examples live in examples/2.6/, are .tsx (or .ts when they
contain no JSX), and run from the repository root with
`node --import tsx examples/2.6/<file>.tsx`. Tests run with
`node --import tsx --test <file>`. Files under examples/ never import from acme-orders/
and never import from another chapter's folder.

### Toolchain rules (binding; from Chapters 2.3-2.5)

- examples/2.6/dom.ts is this chapter's setup module: a copy of examples/2.5/dom.ts
  (registers happy-dom, sets `IS_REACT_ACT_ENVIRONMENT`, exports `type`, `sleep` and
  `cleanup`; header comment says Chapter 2.6). Every client-rendering example imports it
  first (`import "./dom.ts";`; solutions and quiz files `import "../dom.ts";`), before
  any React or TanStack Query import, because react-dom checks for a DOM once, when it
  is loaded (Section 2.3.2). Say so once in 2.6.2 with the cross-reference.
- examples/2.6/fake-api.ts (no JSX, no React): the chapter's small in-process fake API
  for examples, independent of the lab's fake server. It exports a factory such as
  `createFakeApi({ latencyMs, failures })` returning async functions
  (`getProducts(tenantId, signal?)`, `getOrders(tenantId, signal?)`,
  `getOrder(tenantId, id, signal?)`, `placeOrder(tenantId, input)`), a call log or
  counter (`api.calls` / `api.log`) so examples can print how many requests ran, a
  way to make the next N calls fail (`api.failNext(n)`), and honors an AbortSignal
  (rejects with the signal's reason when aborted during the delay). Data is returned as
  fresh copies (structuredClone), as a network would. Exact API chosen by the 2.6.2
  writer, typechecked, and recorded in decisions.md; later sections use it as is.
- Every example that creates a QueryClient ends by unmounting its root and calling
  `queryClient.clear()` (gcTime timers otherwise keep a 5-minute timer; the probe on
  2026-11-23 exited promptly after `clear()`), then `cleanup()`. Writers confirm the
  process exits promptly and say why `clear()` is there (one sentence, first in 2.6.3).
- Examples create the QueryClient with `retry: false` unless retries are the point
  (2.6.3 explains why; TanStack's testing guide recommends it). Examples render without
  `<StrictMode>` unless the point is Strict Mode, so request and render counts are not
  doubled; say so where counts are printed.
- Timings: fake latency makes durations vary by a few milliseconds. Printed durations
  are rounded (for example to the nearest 50 or 100 ms) in the example's own code, and
  the text says the raw numbers vary. Prefer printing request counts and order of
  events over durations wherever the point allows.
- Every quoted compiler error comes from a file in examples/2.6/broken/ (its own
  tsconfig.json copied from examples/2.5/broken/, comment updated), captured as
  `npx tsc -p examples/2.6/broken | grep <file-stem> | fold -s -w 90`.
- Every quoted runtime error or warning is real console output of a saved example
  (`2>&1 | fold -s -w 90`; trim trailing spaces left by fold). No claim rests on a
  deleted probe. No hand-typed output: code and output blocks are inserted from the files
  and real runs.
- Opinions are stated as opinions with a reason ("I recommend ... because ...").

Mapping: the default from course/decisions.md (2026-11-17): 2.6.1 combines items 1 and
2; five core sections; then one section each for anatomy items 4-10 (13 sections).
Placement choices within the default mapping (not deviations): server vs client state
gets 2.6.2 together with the motivating failure of effect-based fetching (Section
2.4.3 promised this move); TanStack Query, QueryClient, useQuery, query key and
deduplication share 2.6.3 (one mechanism: one cache entry per key); staleTime, gcTime
and client cache invalidation share 2.6.4 (the cache lifecycle); mutation and optimistic
update share 2.6.5; request waterfall and prefetching share 2.6.6 (problem and remedy).

| No. | Title | File | Anatomy item | Words (ceiling) |
| --- | --- | --- | --- | --- |
| 2.6.1 | Why this matters, objectives and prerequisites | 2.6.01-why-this-matters.md | 1, 2 | 350 |
| 2.6.2 | Server state vs client state | 2.6.02-server-vs-client-state.md | 3 (core) | 550 |
| 2.6.3 | TanStack Query: the query client, useQuery and query keys | 2.6.03-tanstack-query-basics.md | 3 (core) | 700 |
| 2.6.4 | The cache lifecycle: staleTime, gcTime and invalidation | 2.6.04-cache-lifecycle.md | 3 (core) | 600 |
| 2.6.5 | Mutations and optimistic updates | 2.6.05-mutations-optimistic.md | 3 (core) | 650 |
| 2.6.6 | Request waterfalls and prefetching | 2.6.06-waterfalls-prefetching.md | 3 (core) | 500 |
| 2.6.7 | Guided lab: a fake API, product and order queries, placing an order | 2.6.07-lab-fake-api-queries.md | 4 | 600 |
| 2.6.8 | Common mistakes and debugging clinic | 2.6.08-debugging-clinic.md | 5 | 350 |
| 2.6.9 | Exercises | 2.6.09-exercises.md | 6 | 200 |
| 2.6.10 | Interview questions | 2.6.10-interview.md | 7 | 1,050 |
| 2.6.11 | Self-check quiz | 2.6.11-quiz.md | 8 | 150 |
| 2.6.12 | Summary, cheat sheet and further reading | 2.6.12-summary.md | 9 | 200 |
| 2.6.13 | Answer Key | 2.6.13-answer-key.md | 10 | 700 |
| | Total | | | 6,600 |

Budgets are ceilings (course/decisions.md 2026-11-19): aim for 90-100% of each; do not
use a +10% allowance. The Answer Key is a floor of 700 and a ceiling of 770.

Rules learned from the Chapter 2.1-2.5 reviews, binding here:

- Every core section (2.6.2-2.6.6) gives steps 7, 8 and 9 of the style guide their own
  `###` subsections. Step 7 has broken code with real output, symptom, diagnosis and
  fix. A step (or a part of step 9: performance, security, testing) that does not apply
  is stated in one sentence, never skipped silently.
- Gloss a word at first use if no earlier section defined it (for example "round trip",
  "background refetch", "polling").
- At most 25% of a section's lines are bullets (2.3 review finding 2).
- Defined terms are bold at their definition (2.5 review finding 5).
- Suspense: the only allowed mention is one sentence, "a query can also suspend a
  component; Chapter 2.7". No `useSuspenseQuery`, `suspense` option, `use(promise)` or
  `<Suspense>` code. Error boundaries and transitions: at most a named forward reference
  to Chapter 2.7, no code (`throwOnError` may be named in that sentence only).
- useOptimistic, useActionState and form actions: forward reference to Chapter 2.8 only.
- Memoization: none (Chapter 2.10). Stores: Chapter 2.9 forward reference only.

### 2.6.1 Why this matters, objectives and prerequisites

- File holds `# Chapter 2.6 — Server State & Data Fetching`, the `::: version` box
  (section 5 below), then `## 2.6.1 ...`.
- Scenario: the Acme Orders staff dashboard fetched orders in effects (as Section 2.4.3
  did). On a busy morning: the header badge, the order table and the order drawer each
  fetched the same order list (three requests per page view); switching tenants briefly
  showed the previous tenant's orders; after a clerk placed an order the table kept the
  old list until a full reload, so the clerk placed it again (a duplicate order); and
  the order page loaded customer, then lines, then shipment one after another, taking
  three round trips on a slow hotel Wi-Fi. Motivates: server state as a cache, not a
  copy; one request per key; keys that include the tenant; invalidation after writes;
  waterfalls and prefetching. No code in 2.6.1.
- Objectives (6-7, one line each, bare section numbers as in 2.5.1): tell server state
  from client state and explain why fetching in effects falls short; fetch with
  `useQuery` and design query keys that include every input (tenant included); explain
  deduplication; predict refetches from staleTime and gcTime and invalidate after a
  write; write data with `useMutation` and apply an optimistic update with rollback;
  find and remove request waterfalls with hoisting and prefetching; test query code
  with a fake API and retries off.
- Prerequisites: Chapter 2.3 (2.3.2 state; 2.3.5 derived state), Chapter 2.4 (2.4.2
  effects and cleanup; 2.4.3 race conditions; 2.4.6 custom hooks), Chapter 2.5 (2.5.3
  context and providers; 2.5.4 provider component plus hook); Part 01 at chapter
  level: 1.6 (promises, async/await), 1.7 (errors, AbortController), 1.11 (generics),
  1.12 (runtime validation).
- Terms defined: none. Examples: none.

### 2.6.2 Server state vs client state

- Motivation: the scenario's duplicate requests and stale list, as a small runnable
  example: two components each fetch the order list in an effect (Section 2.4.3 style,
  with an ignore flag), the fake API counts calls; remounting one refetches; a write
  through the API leaves both showing the old list (real output: call counts, old
  data).
- Intuition: server state is a photograph of something you do not own: it was true when
  taken, others keep changing the original, and every component holding its own print
  disagrees sooner or later. Client state is a note you wrote yourself.
- Definitions and internals:
  - client state (defined here): data the browser owns and is the source of truth for
    (form drafts, the open tab, the cart before checkout, UI preferences); it changes
    only when this user acts.
  - server state (defined here): data whose source of truth lives elsewhere (a server,
    a database), that the client holds only as a possibly out-of-date copy: it is
    fetched asynchronously, shared with other users, can change without this client
    knowing, and can fail to load. Consequences the copy must handle: loading and error
    states, caching, sharing one copy among components (deduplication, defined in
    2.6.3), knowing when it is out of date, updating after writes, races (Section
    2.4.3).
  - The effect version re-implements each of those per component; list what it lacks
    (no shared cache, a request per mounted reader, refetch on every mount, no
    invalidation after writes, waterfalls, hand-written races and retries). Request
    waterfall and prefetching are named here with "Section 2.6.6".
- Toolchain sentence: client examples import dom.ts first (Section 2.3.2); the chapter's
  fake API (fake-api.ts) introduced with its latency, call counter and failure switch.
- Smallest example: classify Acme data (cart lines before checkout: client; product
  catalog, orders, stock: server; selected tenant: client, though its list of tenants
  is server). Prose plus a short table is allowed (comparison). Realistic: the two-reader
  effect example above with real call counts.
- What-if variations (real output): (a) a third reader mounts: one more request;
  (b) the API changes after a write: readers keep the old data until remount.
- Steps 7-9: mistake: copying fetched data into `useState` and editing it locally as if
  it were client state (the edited copy and the server diverge; real output after a
  refetch overwrites or does not overwrite the edit); fix: keep server data in a cache
  and write through the server (2.6.5). Trade-offs: a server-state library (TanStack
  Query; SWR and RTK Query named as alternatives, no details) vs effects for one-off
  reads in tiny apps vs framework data loading (Server Components, Part 03 forward
  reference, one sentence); client state stays in useState, useReducer, context or a
  store (Chapter 2.9). Performance: duplicate requests and refetch-on-mount cost
  bandwidth and server load (call counts). Security: server data on the client is a
  copy for display; the server re-checks every write (Part 08 chapter-level reference);
  a stale copy from another tenant is a data leak (Section 2.4.3). Testing: a fake API
  with controllable latency and failures makes loading, error and race states testable
  without a network.
- Terms defined: server state; client state (one glossary row "server state vs client
  state", or two rows; the writer chooses and logs it).
- Examples: examples/2.6/dom.ts, examples/2.6/fake-api.ts,
  examples/2.6/effect-fetch-duplicates.tsx (two readers, remount, stale after write),
  examples/2.6/copy-into-state.tsx (mistake).
- Must avoid: any TanStack Query code (2.6.3); Suspense; useOptimistic.

### 2.6.3 TanStack Query: the query client, useQuery and query keys

- Install (this section is the first that imports the library): from the repository
  root, `npm install -E -D @tanstack/react-query@5.108.0` (root devDependencies, like
  react; exact pin via `-E`). Show the command and its real summary output (counts vary
  with the local cache; say so) and the resulting package.json line. The lab installs it
  in acme-orders/ in 2.6.7.
- Motivation: one place that owns every server-state copy, keyed so every reader of the
  same data shares one request and one result.
- Intuition: a shared library desk: you ask for a book by its call number (the key);
  if a copy is already out on the desk, you read that copy; if someone is fetching it
  from the stacks, you wait for that trip instead of starting another.
- Definitions and internals:
  - TanStack Query (defined here): a library (package @tanstack/react-query, v5) that
    keeps server state in a cache keyed by query keys, fetches with your async function,
    shares results among components, and refetches by rules you configure.
  - QueryClient (glossary row, API term): the object that owns the query cache
    (`new QueryClient({ defaultOptions })`), created once per app at module level (and
    once per test), provided with `<QueryClientProvider client>` (a context provider,
    Section 2.5.3).
  - useQuery (glossary row, API term): `useQuery({ queryKey, queryFn })` subscribes the
    component to one cache entry and returns its state: `status` (`pending`, `error`,
    `success`), `fetchStatus` (`fetching`, `paused`, `idle`), `data` (`T | undefined`
    until success), `error`, `isPending`, `isFetching`, `refetch`. The query function
    receives `{ queryKey, signal }`; pass `signal` to the API so unmounted or cancelled
    requests abort (Chapter 1.7). Errors: the query function throws (or rejects) to
    signal failure; retries: 3 by default in the browser with exponential backoff,
    0 on the server; tests and examples set `retry: false` (testing guide).
  - query key (defined here): the array that identifies a cache entry
    (`["tenants", tenantId, "orders"]`); hashed deterministically (object key order
    does not matter, array order does); must include every variable the query function
    reads, because a key change means "different data" and triggers a fetch, like a
    dependency array (Section 2.4.2). Key factories (`orderKeys.list(tenantId)`) and
    `queryOptions` (helper that keeps key and function together, typed) shown once.
  - deduplication (defined here): several components (or calls) asking for the same
    key while a fetch is in flight share that one fetch and its result (probe 2026-11-23:
    two readers mounted together, one request). Nuance from the caching guide: a reader
    that mounts later, after the data is cached and stale, shows the cached data and
    triggers a background refetch (2.6.4).
  - Race handling: a key change switches the component to the other entry, so a late
    response for the old key cannot overwrite the new one (contrast Section 2.4.3's
    ignore flag). Verify with a run before claiming.
- Smallest example: one `useQuery` for products, printing status transitions and data
  (real output: pending/fetching then success/idle). Realistic: Acme `ordersQuery(tenantId)`
  with a key factory, two readers mounted at once (one request), and a tenant switch
  (key changes, new request, no old-tenant data shown under the new key).
- Toolchain sentence: `queryClient.clear()` at the end of each example (gcTime timers).
- What-if variations (real output): (a) the two readers mount together: one call;
  (b) key without the tenant id: the second tenant gets the first tenant's cached
  orders (this is also the mistake below; may be merged); (c) the API fails with
  `retry: false`: status error and the error message; (d) optional: default retry
  count observed (only if it can run fast; retry delay is exponential, so the writer
  may set `retryDelay: 0` and say so).
- Steps 7-9: mistake: a key that omits a variable the query function reads (the tenant
  id); symptom: tenant B sees tenant A's orders until a refetch; diagnosis: same key,
  same entry; fix: put every input in the key, via a key factory. Second (short,
  broken/ file): reading `data.length` without narrowing; `data` is `T | undefined`
  (real tsc error, expected TS18048; quote only real output). Trade-offs: the library
  adds a dependency (bundle size: name it without numbers unless measured) and a
  concept count; for one read in a tiny app, an effect with cleanup is acceptable
  (opinion with reason). Performance: deduplication; structural sharing keeps `data`
  the same reference when a refetch returns equal data (one sentence, from the important
  defaults page). Security: the tenant (and user) must be in the key, or one tenant's
  cache serves another; validate API responses at the boundary (Chapter 1.12) before
  they enter the cache (the lab uses type guards). Testing: a new QueryClient per test,
  `retry: false`, a fake API; a query can also suspend a component (one sentence,
  Chapter 2.7).
- Terms defined: TanStack Query; QueryClient; useQuery; query key; deduplication.
- Examples: examples/2.6/first-query.tsx, examples/2.6/order-queries.tsx (key factory,
  queryOptions, two readers, tenant switch), examples/2.6/query-error.tsx,
  examples/2.6/key-missing-tenant.tsx, examples/2.6/broken/data-undefined.tsx
  (+ broken/tsconfig.json).
- Must avoid: staleTime and gcTime details (2.6.4; name defaults only if needed with
  "Section 2.6.4"), mutations (2.6.5), prefetching (2.6.6), useSuspenseQuery.

### 2.6.4 The cache lifecycle: staleTime, gcTime and invalidation

- Motivation: the scenario's refetch-on-every-mount and stale-after-write problems;
  readers need to predict when TanStack Query fetches.
- Intuition: milk in the fridge: staleTime is the "best before" date (until then, use it
  without checking); gcTime is how long an unused carton stays in the fridge before it
  is thrown out; invalidation is a recall notice: "whatever the date says, this is bad
  now".
- Definitions and internals:
  - staleTime (defined here): how long fetched data counts as fresh; default 0 (stale at
    once). Fresh data is served without fetching; stale data is served and refetched in
    the background when a new reader mounts, the window regains focus or the network
    reconnects (defaults `refetchOnMount`, `refetchOnWindowFocus`, `refetchOnReconnect`
    all true). `staleTime: Infinity` and `"static"` exist (static: never refetched, not
    even by invalidation? verify before stating; otherwise name `Infinity` only).
  - gcTime (defined here): how long an inactive entry (no mounted reader) stays in the
    cache before garbage collection; default 5 minutes (300000 ms; probe confirmed), in
    v5 renamed from `cacheTime` (version note, verify on the migration guide before
    stating).
  - cache invalidation (client cache) (defined here): marking cached entries stale on
    purpose, regardless of staleTime, so active ones refetch now and inactive ones on
    next use: `queryClient.invalidateQueries({ queryKey })`; keys match by prefix
    (`["tenants", id]` invalidates all of that tenant's queries); `exact: true` limits
    it; the returned promise resolves when the refetch settles. Server-side caching is
    Chapter 6.11 (forward reference, one sentence).
  - Background refetch (gloss): the screen keeps showing cached data while
    `isFetching` is true; `isPending` is only for "no data yet".
- Smallest example: one key, staleTime 0 vs 30 seconds, mount, unmount, mount again;
  print request count and whether data was shown immediately (real output).
  Realistic: Acme orders list with staleTime 30_000, a write through the fake API,
  `invalidateQueries` with a tenant prefix, and the list updated (real output).
- What-if variations (real output): (a) gcTime 0 (or small) and remount after the entry
  is collected: pending again (no cached data); (b) window focus: `focusManager.setFocused`
  (verify the export and its effect in happy-dom; skip if not demonstrable, say how to
  see it in the dev server); (c) `exact: true` vs prefix match: which entries refetch
  (counts).
- Steps 7-9: mistake: after a write, the list stays stale because nothing invalidated
  it (or because the key passed to `invalidateQueries` does not prefix-match: a typo or
  a different shape); symptom: user does the action twice (scenario); diagnosis: React
  Query Devtools (named, package @tanstack/react-query-devtools, not installed; one
  sentence) or log `queryClient.getQueryCache().findAll()` keys; fix: key factory used by
  reads and invalidations. Trade-offs: choosing staleTime per data type (prices: minutes;
  stock or order status: seconds or invalidation; static reference data: long); polling
  (`refetchInterval`, named, glossed) vs invalidation vs server push (Part 07 forward
  reference). Performance: staleTime 0 plus many mounts means many refetches; raising it
  trades freshness for load (counts). Security: cached data stays in memory for gcTime
  after a user signs out; clear the client on sign-out (`queryClient.clear()`; Part 08
  forward reference). Testing: per-test QueryClient avoids cross-test cache leaks; test
  that a write invalidates by asserting the second request.
- Terms defined: staleTime; gcTime; cache invalidation (client cache).
- Examples: examples/2.6/stale-time.tsx, examples/2.6/gc-time.tsx,
  examples/2.6/invalidate-orders.tsx, examples/2.6/invalidate-prefix.tsx,
  examples/2.6/focus-refetch.tsx (only if demonstrable), examples/2.6/missing-invalidation.tsx.
- Must avoid: useMutation (2.6.5; the write here is a direct fake-API call in a
  handler, named as "Section 2.6.5 makes this a mutation"), prefetching (2.6.6).

### 2.6.5 Mutations and optimistic updates

- Motivation: writes need their own lifecycle (pending, error, success), must not be
  retried blindly (a retried "place order" can create two orders), and must update the
  cached reads afterwards; users expect instant feedback.
- Intuition: a mutation is posting a letter: you know when you sent it and whether it
  bounced, and when it arrives the recipient's copy changes, so your old copy of their
  file is out of date. An optimistic update is writing the reply into your copy before
  it arrives, with an eraser ready.
- Definitions and internals:
  - mutation (defined here): a request that changes server state (create, update,
    delete), run on demand rather than on mount; in TanStack Query, `useMutation({
    mutationFn, onMutate, onSuccess, onError, onSettled })` returns `mutate`,
    `mutateAsync`, `status` (`idle`, `pending`, `success`, `error`), `isPending`,
    `variables`, `data`, `error`, `reset` (verify each result field in the 5.108.0
    types before use). Mutations are not retried by default (`retry` 0). Lifecycle
    order: onMutate, mutationFn, onSuccess or onError, onSettled; callbacks receive
    the `onMutate` result and, in 5.108.0, a trailing `context` with `client` (version
    note; verified in the 5.108.0 typings and a probe). Pattern: invalidate the
    affected queries in `onSuccess` or `onSettled`, and return the invalidation promise
    to keep the mutation pending until the refetch settles. `setQueryData` to write a
    returned entity straight into the cache (immutable update, Section 2.3.4).
    useMutation is a glossary API row.
  - optimistic update (defined here, concept): showing the expected result of a write
    before the server confirms it, then reconciling: keep it on success (refetch to the
    server's truth), roll back on error. Two ways in v5: via the UI (render
    `variables` while `isPending`, no cache changes; less code) and via the cache
    (`onMutate`: `cancelQueries` for the key so an in-flight refetch cannot overwrite,
    snapshot with `getQueryData`, write with `setQueryData`, return the snapshot;
    `onError`: restore the snapshot; `onSettled`: invalidate). React 19's
    `useOptimistic` is Chapter 2.8 (forward reference only, no code).
- Smallest example: `useMutation` adding a note to a fake list, with `isPending` and
  invalidation (real output: list before, pending, after). Realistic: Acme "place order"
  optimistic row in the orders list with rollback when the fake API fails
  (real output: optimistic row appears, then removed with the error message).
- What-if variations (real output): (a) the API fails: rollback; (b) the UI-only way
  with `variables` (no cache write); (c) `mutate` called twice quickly: both run (show
  counts) and the risk of duplicate orders (idempotency key named, Part 07 forward
  reference; disabling the button while pending as the client-side guard).
- Steps 7-9: mistake: optimistic write without `cancelQueries`: a refetch already in
  flight lands after the optimistic write and erases the new row (real output with
  fake latencies arranged so the refetch lands last); fix: cancel first. Second
  (short): mutating the cached array in place (`old.push(row)`) instead of returning a
  new array: readers do not update (structural sharing / reference unchanged; real
  output if reproducible, otherwise state the docs' rule: updates must be immutable).
  Trade-offs: optimistic only when success is very likely and the rollback is
  understandable (toggles, likes, notes); not for payments or order placement totals
  the server computes (opinion with reason; the lab shows a "saving" row whose total
  is the client's estimate and is replaced by the server's). Performance: invalidating
  broad prefixes refetches many entries; `setQueryData` with the response avoids a
  round trip. Security: never trust client-computed totals; the server recomputes
  (lab); optimistic UI is display only. Testing: assert optimistic state, then the
  failure rollback, with a fake API that fails on demand.
- Terms defined: mutation (and useMutation API row); optimistic update.
- Examples: examples/2.6/mutation-basic.tsx, examples/2.6/optimistic-order.tsx,
  examples/2.6/optimistic-ui-variables.tsx, examples/2.6/double-submit.tsx (may merge
  into mutation-basic.tsx), examples/2.6/optimistic-no-cancel.tsx,
  examples/2.6/mutate-in-place.tsx (only if the symptom reproduces).
- Must avoid: useOptimistic, useActionState, form actions (Chapter 2.8), Suspense.

### 2.6.6 Request waterfalls and prefetching

- Motivation: the scenario's order page: customer, then lines, then shipment, each
  fetched by a child that renders only after its parent's data arrived; three round
  trips instead of one.
- Intuition: a relay race where each runner waits for the baton, versus everyone
  running their own lane at once.
- Definitions and internals:
  - request waterfall (defined here): requests that run one after another because each
    starts only after an earlier one finishes, though at least some did not need the
    earlier result; total time is the sum of round trips ("round trip" glossed). Two
    kinds (TanStack "Performance & Request Waterfalls" guide): component waterfalls
    (a child's query starts when the child mounts after the parent's data) and true
    dependent queries (the second needs the first's result; `enabled: false` until the
    input exists, shown once).
  - prefetching (defined here): starting a fetch before a component needs it, so the
    data is in the cache when it mounts: on hover or focus of a link, in a parent that
    knows the inputs, or at route level (Part 03). In 5.108.0 the API is
    `queryClient.query(options)` with `.catch(() => {})` to ignore errors (the result is
    cached; set `staleTime` so a fresh entry is not refetched); `prefetchQuery`,
    `fetchQuery` and `ensureQueryData` still exist but are deprecated in favour of
    `query` (version note; verified in the 5.108.0 typings and the prefetching guide).
  - Fixes ranked: hoist independent queries to the parent so they run in parallel
    (several `useQuery` calls in one component run in parallel; `useQueries` named);
    prefetch on intent (hover/focus); change the API to return what the page needs in
    one response (Part 07 forward reference); move fetching to the server (Server
    Components, Part 03, one sentence).
- Smallest example: parent `useQuery` then child `useQuery` with fake latency 100 ms,
  timestamps of request starts (real output, rounded): sequential; hoisted: parallel.
  Realistic: Acme order detail prefetched on hover/focus of an order row
  (`queryClient.query(orderDetailQuery(...))`), so opening it shows data at once
  (real output: request count and "data on first render: yes").
- What-if variations (real output): (a) prefetch with a short staleTime vs none: the
  mount refetches anyway; (b) a truly dependent query with `enabled` (second starts
  only after the first; cannot be removed by hoisting).
- Steps 7-9: mistake: a loading early return in the parent (`if (isPending) return
  <Spinner/>`) hides children whose queries could start now, creating a waterfall
  (real output timings); fix: render children or hoist their queries. Trade-offs:
  prefetching spends bandwidth on data that may not be used (hover, not on every list
  render); hoisting couples parent to children's data needs; API changes are the real
  fix for dependent chains. A query can also suspend a component, which changes where
  waterfalls appear; Chapter 2.7 (one sentence, no code). Performance: total time ~
  sum vs max of latencies (rounded timings). Security: prefetching on hover must use
  the same tenant-scoped keys and authorization as normal reads; does not change
  access (one sentence). Testing: assert request start order with the fake API's log,
  not wall-clock time.
- Terms defined: request waterfall; prefetching.
- Examples: examples/2.6/waterfall.tsx (sequential vs hoisted), examples/2.6/prefetch-on-hover.tsx,
  examples/2.6/dependent-query.tsx, examples/2.6/prefetch-stale-time.tsx (may merge into
  prefetch-on-hover.tsx).
- Must avoid: useSuspenseQuery, useSuspenseQueries, usePrefetchQuery (suspense-oriented;
  at most named with Chapter 2.7), lazy (Chapter 2.7), Server Components code.

### 2.6.7 Guided lab: a fake API, product and order queries, placing an order

- Steps (details in section 3): (1) install @tanstack/react-query 5.108.0 in
  acme-orders/ with `npm install -E @tanstack/react-query@5.108.0` (dependencies, like
  react; real output; counts vary); (2) web/src/api/fake-server.ts and its test (seed
  data moved from App.tsx and demoOrders.ts; latency and failure controls); (3)
  web/src/api/client.ts (fetch-shaped calls, response validation with type guards,
  `ApiError`) and its test; (4) web/src/api/ApiContext.tsx (provider + `useApi`,
  Section 2.5.4 pattern) and web/src/api/queries.ts (key factory with tenant id,
  `productsQuery`, `ordersQuery`, `usePlaceOrder` with optimistic row, rollback and
  invalidation) and queries.test.tsx; (5) ProductList fetches products with the query
  (loading, error with Retry, empty); (6) orders: RecentOrders reads the orders query
  and feeds OrderTable; OrderTable marks the optimistic row; (7) Cart's "Place order"
  button runs the mutation and clears the cart on success; (8) main.tsx creates the
  QueryClient and the dev fake server (latency, a failure rate) once at module level;
  (9) tests updated with a `withQuery` helper; `npm test`, `npm run typecheck`,
  `npm run build:web` (real output; durations and hashes vary, say so).
- Security paragraph: tenant id in every key; the server recomputes totals from its own
  prices and ignores client totals; responses validated before caching; clear the
  QueryClient on tenant/user sign-out (named, not built; sign-in is Part 08).
- Terms defined: none.
- Must avoid: Suspense and error boundaries (Chapter 2.7 builds OrderHistory with them),
  useOptimistic and form actions (Chapter 2.8 builds the checkout form), Zustand.

### 2.6.8 Common mistakes and debugging clinic

- New material only (core sections own: copy into state, key missing tenant, `data`
  undefined, missing invalidation, optimistic write without cancel, mutate in place,
  loading early return waterfall). Each with broken code, real output, symptom,
  diagnosis, fix:
  1. A QueryClient created inside a component (`const client = new QueryClient()` in
     App's body): every re-render makes an empty cache, so data refetches and flashes
     pending (real output: request count after a parent re-render); fix: module level
     (or `useState(() => new QueryClient())`, named once).
  2. Tests with default retries: a failing query stays pending for several seconds
     (3 retries with exponential backoff) and the assertion times out or runs late
     (real output with measured, rounded time, only if it runs under ~10 s; otherwise
     show the attempt count with `retryDelay: 0` and say what the default delay adds);
     fix: `retry: false` in the test client.
  3. Unstable or non-serializable key parts (a `Date` or a function, or an object
     created per render with a different shape): keys never match or always differ;
     show what actually happens with a function or class instance in a key (verify);
     fix: plain serializable values.
  4. Debugging method: log `status`/`fetchStatus` per render; inspect the cache with
     `queryClient.getQueryCache().findAll()` (keys, `state.dataUpdatedAt`,
     `isStale()`); React Query Devtools named (not installed).
- Examples: examples/2.6/clinic-client-in-render.tsx, examples/2.6/clinic-test-retries.tsx
  (or .test.tsx), examples/2.6/clinic-key-values.tsx.
- Terms defined: none.

### 2.6.9 Exercises

- Six exercises, two per tier, in prose inside `::: exercise` callouts (no code or
  output in the section); solutions in 2.6.13, files in examples/2.6/solutions/
  (self-contained; client files start with `import "../dom.ts";`; each solution may
  copy the small fake API it needs or import `../fake-api.ts` from its own chapter
  folder):
  - Guided 1: an `orderQuery(tenantId, orderId)` with a key from a factory; show that
    two different ids make two requests and the same id one (ex-order-query.tsx).
  - Guided 2: choose a staleTime so remounting a product list within 30 seconds does
    not refetch; prove it with call counts (ex-stale-time.tsx).
  - Independent 1: a "mark shipped" mutation that updates the order with `setQueryData`
    from the response and invalidates the list (ex-mark-shipped.tsx).
  - Independent 2: a node:test test of a component that shows an error and a Retry
    button, with a fake API failing once (ex-retry-button.tsx,
    ex-retry-button.test.tsx).
  - Challenge 1: an optimistic "add note" with cancel, snapshot and rollback, with a
    test that a failure restores the list (ex-optimistic-note.tsx,
    ex-optimistic-note.test.tsx).
  - Challenge 2: remove a three-level waterfall (customer, lines, shipment) by hoisting
    the independent queries and prefetching the dependent one on hover; print request
    start order before and after (ex-waterfall-fix.tsx).
- Exercise solution notes for 2.6.13 are recorded in this plan by the 2.6.9 writer
  (each solution probed with a throwaway run).

### 2.6.10 Interview questions

- 10 questions in `::: interview` callouts: a bold numbered question, a model answer of
  80-100 words, and one follow-up question; follow-up answers (2-3 sentences) in 2.6.13.
  Ceiling 1,050 prose words. Questions:
  1. What is the difference between server state and client state, and why does it
     matter for tool choice?
  2. What goes wrong when you fetch data in `useEffect` in a large app?
  3. How do you design query keys? What must go in them, and what happens if you
     forget a variable (multi-tenant answer)?
  4. Explain staleTime vs gcTime with their defaults; when does a query refetch?
  5. How does deduplication work, and when does a second reader still cause a request?
  6. After a mutation, how do you keep the UI consistent: invalidate, `setQueryData`,
     or both?
  7. Walk through an optimistic update with rollback; what races must you handle?
  8. When would you not use an optimistic update?
  9. What is a request waterfall, how do you find one, and how do you remove it?
  10. How do you test components that use TanStack Query?
- No examples; answers cite the chapter's example files by name. Follow-up notes for
  2.6.13 are recorded in this plan under "Interview follow-up notes".

### 2.6.11 Self-check quiz

- 9 numbered short-answer questions, no answers here. 3 "what does this print"
  questions with code in examples/2.6/quiz/ (two readers mounted together: request
  count; staleTime 0 vs 10_000 remount request counts; prefix invalidation: which of
  three keys refetch), shown without output; real output and answer notes recorded in
  this plan under "Quiz answer notes".

### 2.6.12 Summary, cheat sheet and further reading

- Summary paragraph of 2.6.2-2.6.7. Cheat sheet: one runnable, type-checked file
  examples/2.6/cheat-sheet.tsx whose comments state the rules, with real output (same
  format as 2.5.12).
- Further reading (fetch each on the day of writing; list only pages that load; at
  most five bullets): TanStack Query v5 guides "Important Defaults", "Query Keys",
  "Caching", "Query Invalidation", "Optimistic Updates", "Prefetching", "Performance &
  Request Waterfalls", "Testing"; references useQuery, useMutation, QueryClient
  (URLs in section 6).

### 2.6.13 Answer Key

- 700-770 prose words: 9 quiz answers with explanations (quiz files re-run, output must
  match the plan notes), all six exercise solutions with real output (files in
  examples/2.6/solutions/), 10 interview follow-up answers of 2-3 sentences each.
  Insert code and output by script from the files and real runs.

## 2. Terms

Owned by this chapter (part-02.md section 3), with the defining section:

| Term | Section |
| --- | --- |
| server state vs client state | 2.6.2 |
| TanStack Query | 2.6.3 |
| query key | 2.6.3 |
| deduplication | 2.6.3 |
| staleTime | 2.6.4 |
| gcTime | 2.6.4 |
| cache invalidation (client cache) | 2.6.4 |
| mutation | 2.6.5 |
| optimistic update (concept) | 2.6.5 |
| request waterfall | 2.6.6 |
| prefetching | 2.6.6 |

Additional glossary rows (API terms owned by no Part-plan row, like useEffect in 2.4):
QueryClient (2.6.3), useQuery (2.6.3), useMutation (2.6.5). "Background refetch",
"round trip" and "polling" are glossed inline, no rows.

Allowed earlier mentions used here (one sentence each, forward reference): Suspense and
query suspending, error boundary, transitions (Chapter 2.7); useOptimistic,
useActionState, schema validation in forms (Chapter 2.8); stores (Chapter 2.9); Server
Components and route-level loading (Part 03); server-side caching (Chapter 6.11);
idempotency keys and API design (Part 07); sign-out and authorization (Part 08); React
Query Devtools (named only). Not used or named at all: useSuspenseQuery,
useSuspenseQueries, use(promise), lazy, memo, useMemo, useCallback, React Compiler.

Cross-references: Sections 2.3.2 (state, dom.ts order), 2.3.4 (immutable updates),
2.3.5 (derived state), 2.4.2 (effects, cleanup, dependency array), 2.4.3 (race
conditions, ignore flag, abort), 2.4.6 (custom hooks), 2.5.3 (context provider),
2.5.4 (provider component plus hook), 2.5.7 (tenant context, OrderTable). Other Parts,
chapter level: 1.6 (promises), 1.7 (errors, AbortController), 1.11 (generics), 1.12
(runtime validation), Part 03, Chapter 6.11, Part 07, Part 08.

## 3. Lab

Matches part-02.md section 6, row 2.6 (creates web/src/api/fake-server.ts,
web/src/api/client.ts, web/src/api/queries.ts + tests; changes ProductList.tsx,
OrderTable.tsx). Needs from Chapter 2.5: TenantContext.tsx (`Tenant`, `TenantProvider`,
`useTenant`, `useFormatMoney`), OrderTable.tsx (compound; `Order` type; root takes
`orders`), demoOrders.ts, App.tsx (module-level tenants, `productsByTenant`, tenant
switcher, `<Cart key={tenant.id} products taxRateBps={825} />`, `RecentOrders`),
Cart.tsx (`products` prop passed to ProductList; `cartTotals`), web/test/render.tsx,
web/test/tenant.tsx, App.test.tsx.

Install: `npm install -E @tanstack/react-query@5.108.0` in acme-orders/ (dependencies;
exact pin). Root devDependencies get the same version in Section 2.6.3.

Creates in acme-orders/web/:
- src/api/fake-server.ts: an in-process fake HTTP API. `createFakeServer(options?)`
  with seed data per tenant (products and orders moved from App.tsx and demoOrders.ts),
  `latencyMs` (default for dev, 0 in tests), failure control (`failNext(n)` and an
  optional `failureRate` with an injectable `random` so tests are deterministic), and a
  fetch-shaped handler `fetch(path, init?) => Promise<Response>` (global `Response`;
  JSON bodies; honors `init.signal`). Routes: `GET /api/tenants/:tenantId/products`,
  `GET /api/tenants/:tenantId/orders`, `POST /api/tenants/:tenantId/orders` (body:
  `{ lines: { productId, quantity }[] }`; the server looks up its own prices, computes
  subtotal, tax at 825 bps with the existing `cartTotals`/`taxOf` rules and
  `roundHalfEven`, assigns an id and `placedAt` (ISO date; the writer chooses how to
  make it deterministic in tests), status "pending", returns 201 with the order);
  unknown tenant or product: 404/400 with a JSON error. Failures return 503.
- src/api/fake-server.test.ts: routes, per-tenant isolation, server-computed total,
  failNext, abort.
- src/api/client.ts: `createApiClient(fetchFn)` returning `getProducts(tenantId,
  signal?)`, `getOrders(tenantId, signal?)`, `placeOrder(tenantId, input)`; checks
  `response.ok`, throws `ApiError` (status, message); parses JSON as `unknown` and
  validates with type guards (`isProduct`, `isOrder`, in the style of `isCartState`);
  invalid data throws.
- src/api/client.test.ts: happy paths, ApiError on 503, invalid payload rejected.
- src/api/ApiContext.tsx (lab addition): `ApiProvider({ client, children })` and
  `useApi()` throwing outside the provider (Section 2.5.4 pattern), so tests inject a
  client over a fake server.
- src/api/queries.ts: `queryKeys` factory (`all(tenantId) = ["tenants", tenantId]`,
  `products(tenantId)`, `orders(tenantId)`), `productsQuery(api, tenantId)` and
  `ordersQuery(api, tenantId)` via `queryOptions` (staleTime chosen and justified:
  products longer, orders shorter), hooks `useProducts()` and `useOrders()` reading the
  tenant from context, `usePlaceOrder()` (useMutation; onMutate cancels and snapshots
  the tenant's orders and inserts an optimistic order marked pending; onError rolls
  back; onSettled invalidates `queryKeys.orders(tenantId)`; no retry).
- src/api/queries.test.tsx: products load per tenant (different keys, no cross-tenant
  data); dedup (two readers, one request); place order: optimistic row visible, then the
  server's order after invalidation; failure rolls back and exposes the error.
- src/orders/RecentOrders.tsx (lab addition; moved out of App.tsx): reads
  `useOrders()`; pending text, error text with a Retry button (`refetch`), then the
  compound OrderTable as in 2.5.7.
- test/query.tsx (lab addition): `createTestQueryClient()` (`retry: false`, a new
  client per call) and `withQuery(ui, { server?, client? })` wrapping in
  QueryClientProvider and ApiProvider over a fake server with latency 0; tests may also
  need a small `waitFor`/settle helper (in render.tsx or query.tsx; writer chooses and
  logs it).

Changes in acme-orders/web/ (existing tests keep their assertions where the behavior is
unchanged; only setup changes, which the text states):
- src/catalog/ProductList.tsx: drops the `products` prop; reads `useProducts()`; shows
  a loading message, an error with Retry, the empty message, or the cards. ProductCard
  unchanged.
- src/orders/OrderTable.tsx: `Order` gains an optional client-only marker for an
  optimistic order (for example `pending?: true` or a separate `OptimisticOrder` type;
  writer chooses), and the default row shows it as "Saving..." with `aria-busy`; sorting
  unchanged. (The root keeps its `orders` prop; RecentOrders feeds it from the query.)
- src/orders/demoOrders.ts: deleted (data moved to the fake server seed); say so.
- src/cart/Cart.tsx: drops the `products` prop; adds a "Place order" button that calls
  `usePlaceOrder()` with the cart's product ids and quantities, is disabled while
  pending, clears the cart on success and shows the error on failure.
- src/App.tsx: drops `productsByTenant` and RecentOrders' demo data; renders
  `<Cart key={tenant.id} taxRateBps={825} />` and `<RecentOrders />`.
- src/main.tsx: module-level `queryClient` and dev fake server (latency around 400 ms,
  a small failure rate so error UI can be seen; values chosen by the writer) wrapped
  in `QueryClientProvider` and `ApiProvider`.
- Tests: ProductList.test.tsx, Cart.test.tsx, App.test.tsx and OrderTable tests adapted
  to the query setup (`withQuery`), waiting for data where needed; App.test.tsx still
  checks the tenant switch (prices, orders, saved cart). web/test/before/ stays
  unchanged (it imports only its own copy, money.ts and render.tsx; the writer
  re-checks this).

`npm test`, `npm run typecheck` and `npm run build:web` must pass in acme-orders/.

## 4. Word budget

6,600 prose words (Part plan target 6,800; course/decisions.md 2026-11-19 sets plan
targets near 6,600 with ~400 words of headroom under 7,000; 6,600 is within 10% of
6,800, so not a deviation). Core sections 2.6.2-2.6.6 total 3,000; interview 1,050 (10
questions, 80-100-word answers); Answer Key 700 (floor; ceiling 770). Per-section
budgets in section 1; they are ceilings.

## 5. Versions (`::: version` box in 2.6.1)

From course/versions.md: Node.js 26.13.1, TypeScript 6.0.3, React and react-dom 19.3.1,
@types/react and @types/react-dom 19.3.0, tsx 4.23.15,
@happy-dom/global-registrator 21.0.4, Vite 8.3.8 and @vitejs/plugin-react 6.3.0 (the
lab runs `npm run build:web`), @tanstack/react-query 5.108.0.

Version notes inside sections: `cacheTime` renamed `gcTime` in v5 (2.6.4; verify on the
v5 migration guide first); `prefetchQuery`, `fetchQuery` and `ensureQueryData`
deprecated in favour of `queryClient.query` in 5.108.0 (2.6.6); mutation callbacks'
trailing `context` argument with `client` in 5.108.0 (2.6.5; do not claim the version
that introduced it).

## 6. Verification notes

Checked on 2026-11-23 (Node 26.13.1):

- npm registry: @tanstack/react-query 5.108.0 exists (published 2026-11-17), depends
  on @tanstack/query-core 5.108.0, peers react ^18 || ^19 and @types/react ^18 || ^19
  (optional). Latest is 5.108.4 (2026-11-23); the pin stays 5.108.0 (versions.md row
  verified 2026-11-18, under 30 days; patch releases only).
- Probe (scratch install of 5.108.0 with react 19.3.1 and happy-dom 21.0.4; throwaway,
  not quoted): two `useQuery` readers of one key mounted together made 1 request
  (pending/fetching, then success/idle); the cache entry's gcTime was 300000 with
  staleTime unset; `invalidateQueries({ queryKey })` with an active reader refetched (2
  requests); `queryClient.query()` rejected with the queryFn's error after 1 attempt
  (no retry by default) and cached a successful result (`getQueryData`); useMutation's
  onMutate received `(variables, context)` with `context.client` equal to the
  provider's client, and onSettled received `(data, error, variables, onMutateResult)`;
  the process exited after unmount and `clear()`.
- 5.108.0 typings (query-core hydration-*.d.ts): `query()` exists ("replaces the
  deprecated fetchQuery"); `prefetchQuery` and `fetchQuery` are `@deprecated Use
  queryClient.query(options) instead` (prefetch: "You can swallow errors with
  `.catch(noop)`"); `ensureQueryData` deprecated for `query({ ...options, staleTime:
  'static' })`; `invalidateQueries(filters?, options?): Promise<void>`;
  `setQueryData(queryKey, updater, options?)`; `StaleTime = number | 'static'`; mutation
  callbacks `onMutate(variables, context)`, `onSuccess(data, variables, onMutateResult,
  context)`, `onError(error, variables, onMutateResult | undefined, context)`,
  `onSettled(data | undefined, error | null, variables, onMutateResult | undefined,
  context)`. react-query exports include queryOptions, useQueries, useMutationState,
  usePrefetchQuery, useSuspenseQuery (the last two not taught).
- Docs fetched 2026-11-23 (tanstack.com, v5):
  - https://tanstack.com/query/v5/docs/framework/react/guides/important-defaults:
    cached data stale by default; inactive queries garbage collected after 5 minutes;
    failed queries retried 3 times with exponential backoff; refetch of stale queries
    on mount, window focus and reconnect; structural sharing on.
  - https://tanstack.com/query/v5/docs/framework/react/reference/useQuery: staleTime
    default 0; gcTime 5 minutes (Infinity during SSR); retry 3 on the client, 0 on the
    server; status pending/success/error; fetchStatus fetching/paused/idle; isLoading =
    isFetching && isPending; throwOnError default false.
  - https://tanstack.com/query/v5/docs/framework/react/reference/useMutation: mutation
    retry default 0; callback parameters as in the typings; `scope` serializes
    mutations with the same id.
  - https://tanstack.com/query/v5/docs/reference/QueryClient: invalidateQueries refetch
    type defaults to 'active'; setQueryData must be immutable and an `undefined`
    updater result leaves the cache untouched; getQueryData not reactive;
    cancelQueries reverts to the pre-fetch state by default; prefetchQuery,
    fetchQuery, ensureQueryData marked deprecated.
  - https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates:
    UI approach via `variables`; cache approach with cancelQueries, getQueryData,
    setQueryData, rollback in onError, invalidate in onSettled; `context.client` used.
  - https://tanstack.com/query/v5/docs/framework/react/guides/prefetching: uses
    `queryClient.query(...).catch(noop)` with a staleTime on hover/focus; "replace the
    use of the now deprecated prefetchQuery and ensureQueryData".
  - https://tanstack.com/query/v5/docs/framework/react/guides/request-waterfalls
    ("Performance & Request Waterfalls"): definition, dependent and nested-component
    waterfalls, hoisting, prefetching, API changes, Server Components.
  - https://tanstack.com/query/v5/docs/framework/react/guides/query-keys: arrays,
    deterministic hashing (object key order irrelevant, array order matters), include
    every variable the queryFn uses.
  - https://tanstack.com/query/v5/docs/framework/react/guides/query-invalidation:
    prefix matching, `exact: true`, `predicate`; active queries refetch.
  - https://tanstack.com/query/v5/docs/framework/react/guides/caching: lifecycle; a
    later instance with stale data shows the cache and refetches in the background.
  - https://tanstack.com/query/v5/docs/framework/react/guides/testing: new QueryClient
    per test, `retry: false` in defaultOptions.

Not verified yet (writers must check before relying on them):
- Whether useQuery's default retry is 3 inside happy-dom (the library may detect a
  server environment); quote only observed behavior (2.6.3, 2.6.8).
- The v5 rename of `cacheTime` to `gcTime` (migration guide) and the exact semantics
  of `staleTime: 'static'` vs `Infinity` with invalidation (2.6.4).
- `focusManager.setFocused` export and focus refetch in happy-dom (2.6.4 what-if b).
- That a key change protects against a late response for the old key, without an
  ignore flag (2.6.3); confirm by a run.
- That an optimistic write without `cancelQueries` is overwritten by an in-flight
  refetch in the fake setup, and whether in-place mutation of cached data visibly fails
  (2.6.5).
- useMutation result fields (`status` values, `variables`, `reset`, `isIdle`) in the
  5.108.0 typings (2.6.5).
- What happens with a function or class instance in a query key (2.6.8 case 3).
- The tsc error text for reading `data` without narrowing (2.6.3; expected TS18048).
- npm install summary output for both installs (counts vary).
- The further-reading URLs (fetch on the day of writing).

## 7. Notes recorded by section writers

(Exercise solution notes, interview follow-up notes and quiz answer notes are added
here by the 2.6.9, 2.6.10 and 2.6.11 writers.)

### Exercise solution notes (2.6.9 writer, 2026-11-24; each probed with a throwaway run)

- Guided 1 (examples/2.6/solutions/ex-order-query.tsx): `orderKeys.all/detail` factory
  and `orderQuery(tenantId, orderId)` with `queryOptions`, queryFn `api.getOrder`;
  three readers (A-1001, A-1002, A-1001) mounted together log 2 requests.
- Guided 2 (ex-stale-time.tsx): Products with `staleTime: 30_000`; mount, unmount,
  remount on one client: staleTime 0 makes 2 calls, 30_000 makes 1.
- Independent 1 (ex-mark-shipped.tsx): fake-api.ts has no ship endpoint, so the file
  holds a tiny in-file server (getOrders, getOrder, shipOrder); useMutation onSuccess
  `client.setQueryData(detailKey(order.id), order)` then returns
  `client.invalidateQueries({ queryKey: listKey, exact: true })`; log: getOrders,
  getOrder, shipOrder, getOrders; detail shows shipped before the list does.
- Independent 2 (ex-retry-button.tsx, ex-retry-button.test.tsx): `isError` renders the
  message and a Retry button calling `refetch`; test with `createFakeApi({ failures: 1 })`
  and `retry: false`: error text, click Retry, "2 products", `api.calls === 2`.
- Challenge 1 (ex-optimistic-note.tsx, ex-optimistic-note.test.tsx): in-file notes API
  with failNext; onMutate cancelQueries, snapshot, append; onError restore; onSettled
  invalidate. Test needs `await act(() => sleep(2))` after the click before asserting
  the optimistic item (onMutate does not run within the click's act); then success
  keeps ["first", "second"], failure restores ["first"] (passed 3 of 3 runs).
- Challenge 2 (ex-waterfall-fix.tsx): in-file `get(name, value)` with 100 ms latency
  logging start times (rounded to 50); nested customer -> lines -> shipment (shipment id
  from lines) vs hoisted customer + lines with shipment `enabled` on lines, plus hover
  prefetch `query(customer)`, `query(lines).then(l => query(shipQ(l.shipmentId)))`,
  staleTime 30_000; hover, 150 ms, click. Observed: nested starts 150/250/400, shown
  500; fixed starts 0/0/100, shown 200 (50 ms after the click).

### Interview follow-up notes (2.6.10 writer, 2026-11-24)

Every example cited in 2.6.10 was re-run with Node 26.13.1 on 2026-11-24 and its output
matched the book sections. 2.6.13 writes each answer in 2-3 sentences; no new example
files are needed.

1. Tenants a user may open: server state (2.6.2 table), because the server decides
   access; the selected tenant among them is client state. The server re-checks access
   on every request (Part 08), so the client list is only a display copy.
2. An effect fetch that stays needs cleanup: an ignore flag or an AbortController abort,
   so a late answer for an old input is never shown (Section 2.4.3); `<StrictMode>`
   mounts twice in development (Section 2.4.2), which exposes missing cleanup. Fine for
   one read in a small app (2.6.2 trade-offs).
3. Object property order does not matter: hashKey sorts plain-object keys before
   `JSON.stringify` (query-core 5.108.0 utils.js; Query Keys guide), so `{ a, b }` and
   `{ b, a }` hash the same. Array order matters: `["a", "b"]` and `["b", "a"]` are two
   entries.
4. `staleTime: Infinity`: data never goes stale by time, so mount, focus and reconnect
   do not refetch (stale-time.tsx at 30_000 already showed 1 call); `invalidateQueries`
   still marks it stale and refetches active readers (2.6.4). gcTime still removes it
   once unused.
5. Count requests in the fake API: order-queries.tsx printed calls: 1 for two readers;
   the lab test "three readers of one key make the same requests as one reader"
   compares the request log of three readers with that of one.
6. A promise returned from a mutation callback is awaited, so the mutation stays
   `pending` until the refetch settles and `isPending` covers the window in which the
   list is still old; optimistic-order.tsx showed `error` only after the refetch
   settled (2.6.5).
7. Overlapping optimistic writes: give them the same `scope.id` so they run one after
   another (5.108.0 typings: "Mutations sharing the same `scope.id` run serially"), or
   roll back by removing only your own optimistic row instead of restoring a whole
   snapshot, and let `onSettled` invalidation bring the server's truth.
8. `disabled={isPending}` stops a second click on this client (mutation-basic.tsx:
   placeOrder 2 without the guard, 1 with it); other tabs and network retries need an
   idempotency key checked by the server (Part 07).
9. Prefetching is wasteful for every rendered row (bandwidth for unused data) and when
   its staleTime differs from the reader's: prefetch-on-hover.tsx with staleTime 0 made
   2 requests, with 30_000 one. It uses the same tenant-scoped keys: it changes when
   data loads, never who sees it.
10. The lab's `render` uses `<StrictMode>`, which mounts, unmounts and mounts again in
    development; the unmount aborts the first request through its signal, so a fresh
    page logs two GETs; production makes one (2.6.7).

### Quiz answer notes (2.6.11 writer, 2026-11-24)

Code questions were run from the repository root with Node 26.13.1, React 19.3.1,
@tanstack/react-query 5.108.0 and happy-dom 21.0.4 (three runs each, identical); the
output below is real (2.6.13 re-runs them and pastes it with the command line).

1. Code: examples/2.6/quiz/q1-readers.tsx. Real output:
   ```text
   $ node --import tsx examples/2.6/quiz/q1-readers.tsx
   calls: 2 (getOrders acme-us, getOrders acme-jp)
   ```
   Explanation: one cache entry per key; the two acme-us readers mounted together share
   one fetch (deduplication), acme-jp's key differs, so it gets its own (2.6.3,
   order-queries.tsx).
2. Cached data stays on screen (`status` success means data exists) while a background
   refetch runs (`fetchStatus` fetching), for example because stale data got a new
   reader, focus or reconnect (2.6.4, stale-time.tsx).
3. Code: examples/2.6/quiz/q3-remount.tsx. Real output:
   ```text
   $ node --import tsx examples/2.6/quiz/q3-remount.tsx
   staleTime 0: calls 2
   staleTime 10000: calls 1
   ```
   Explanation: with staleTime 0 the data is stale on arrival, so the remount refetches;
   with 10_000 it is still fresh after ~60 ms and is served from the cache without a
   request (2.6.4, stale-time.tsx; the template literal prints 10000).
4. How long an entry with no mounted reader (inactive) stays cached before garbage
   collection removes it; default 5 minutes (300,000 ms); a reader mounting in time sees
   the cached data at once (2.6.4, gc-time.tsx; named `cacheTime` before v5).
5. Code: examples/2.6/quiz/q5-prefix.tsx. Real output:
   ```text
   $ node --import tsx examples/2.6/quiz/q5-prefix.tsx
   refetched: getOrders acme-us, getOrder acme-us A-1001
   ```
   Explanation: invalidateQueries matches keys by prefix, so the list key and the
   detail key that starts with it are marked stale and, being active, refetch despite
   staleTime 30_000; the products key does not start with the filter (2.6.4,
   invalidate-orders.tsx; `exact: true` would refetch only the list).
6. The new tenant's screen shows the previous tenant's orders, with no new request:
   both tenants map to one key, so one cache entry (2.6.3, key-missing-tenant.tsx:
   acme-jp shows A-1001 A-1002, calls stay 1). It is a tenant data leak; fix: the tenant
   id in every key (key factory).
7. A background refetch already in flight would land after the optimistic write and
   replace the cache with the old list; cancelQueries aborts it, and the aborted fetch
   leaves the cache as it was (2.6.5, optimistic-no-cancel.tsx).
8. Client: `disabled={isPending}` (mutation-basic.tsx: placeOrder 2 calls without it,
   1 with it); server: an idempotency key the server checks, so retries and other tabs
   cannot duplicate (Part 07). Mutations are not retried by default for this reason
   (2.6.5).
9. Hoist the queries into a parent that knows every input (useQueries named), or
   prefetch (`queryClient.query(options).catch(() => {})` on hover, sharing staleTime);
   neither helps a truly dependent query whose input comes from an earlier response:
   that needs an API change (Part 07) or server-side fetching (Part 03) (2.6.6,
   waterfall.tsx, dependent-query.tsx).
