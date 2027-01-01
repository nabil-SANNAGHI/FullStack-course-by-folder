@@generated@@
## 5.8.16 Summary, cheat sheet, further reading, answer key

Work that must not run inside the request goes to a queue behind a port the feature owns
(5.8.2). Loops run the jobs, retry retryable errors and keep the failed ones (5.8.3).
The tenant travels in the job data (5.8.4). A tick is guarded against overlap (5.8.5),
and a lease picks one instance to run it (5.8.6). An event is best effort (5.8.7). An
import answers `202`, and a key makes a retry one job (5.8.8). BullMQ puts the same port
on Redis (5.8.9), and `close()` ends it in order (5.8.10).

Lab A put the port, the memory queue, the lease and the `order.stored` listener into
`acme-orders` (5.8.11); Lab B added the imports API and the shutdown test (5.8.12). Both
suites run with no Redis. The runs count tries and record orders, and none read a clock.

```text
Port       JobQueue: add is accepted, not run; the feature owns it, not the broker
Loops      8 jobs on 3 loops: most at once 3; try 1, 2, 3 then completed
Failed     permanent: attempts 1; retryable down-1: attempts 3; both reasons kept
Tenant     in the job data; a handler that forgets fails closed on the loops
Tick       plain cron: 2 alive; waitForCompletion: 1; each instance carries it
Lease      none: started 2; lease: started 1, skipped 1; not re-entrant
Events     emit returned true, an error was only logged; emitAsync rejected
Imports    202 and Location; same key 202, other body 409; claim before await
BullMQ     restart: memory undefined, bullmq waiting; queue.drain() deleted 2
Close      running job ends, waiting stays, add refused; onModuleDestroy first
Labs       test:nest A 223, B 246; mutants A 31 of 246 and B 13 of 159 survived
Exercises  six starters fail, six solutions pass; 7 of 215 mutants survived
```

### Checklist

- Put the tenant in the job; claim the key before the first `await`.
- Guard the tick, lease the run, close the queue in `onModuleDestroy`.

### Obligations paid

The retry of 1.7.6 is the loops' retry (5.8.3). The tenant and a queue message of 5.6.7,
5.7.6 and 5.7.16 travel in the job (5.8.4), the outbox is named (5.8.7; Chapter 7.10),
and `placeMany` serves the feed import (5.8.8, 5.8.12). Redis itself and delivery
guarantees are left to Chapters 6.12 and 7.9.

### Further reading

Tried on 2026-12-31 (`examples/5.8/probe-reading.sh`, saved twice, identical): the [Node
async context page](https://nodejs.org/api/async_context.html) and the READMEs of
[`@nestjs/schedule`](https://github.com/nestjs/schedule),
[BullMQ](https://github.com/taskforcesh/bullmq) and
[node-cron](https://github.com/kelektiv/node-cron) (raw files) answered 200.
`docs.nestjs.com` and `docs.bullmq.io` answered 000 (blocked here); recalled, verify at
docs.nestjs.com `/techniques/task-scheduling` and `/techniques/events`, and at
docs.bullmq.io.

@@text examples/5.8/probe-reading-output.txt@@

::: version
Every run used Node 26.14.0, Nest 12.8.0, `@nestjs/schedule` 12.0.5,
`@nestjs/event-emitter` 12.0.4, `bullmq` 6.9.11 and TypeScript 6.0.3.
:::

### What we did not verify

An `@Interval` or `@Timeout` firing and a throwing tick (a real-clock probe made
while planning saw them, and is not rerun); a real clock for a lease; two hosts; BullMQ
retries across a worker crash; Redis persistence or `noeviction`; an outbox; delivery
guarantees.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.8.15):

@@text examples/5.8/quiz-output.txt@@

**1.** `2`: two loops (5.8.3).

**2.** `3`: the first try and two retries (5.8.3).

**3.** `1`: a permanent error fails at once (5.8.3).

**4.** `1`: the second `add` returned the first job, so the job keeps its data (5.8.3).

**5.** `failed`: its three tries were used up (5.8.3).

**6.** `waiting`: `close()` lets the running job end, not the waiting one (5.8.10).

**7.** `the queue is closed`: `add()` is refused (5.8.10).

**8.** `false`: the lease is held (5.8.6).

**9.** `false`: B took the expired lease, and A's late release deleted nothing, so B
still holds it (5.8.6).

### Exercise solutions

`bash examples/5.8/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 215 run, 208 killed, 7 survived, 5.8.14):

**1. `ex-cap`** (5.8.3).

@@code ts examples/5.8/solutions/ex-cap/capped-queue.mts@@

@@slice examples/5.8/exercises-output.txt cap@@

**2. `ex-priority`** (5.8.3).

@@code ts examples/5.8/solutions/ex-priority/priority-queue.mts@@

@@slice examples/5.8/exercises-output.txt priority@@

**3. `ex-renew`** (5.8.6).

@@code ts examples/5.8/solutions/ex-renew/renewable-lock.mts@@

@@slice examples/5.8/exercises-output.txt renew@@

**4. `ex-tick`** (5.8.5). The check covers the guard, not the timer.

@@code ts examples/5.8/solutions/ex-tick/ticks.mts@@

@@slice examples/5.8/exercises-output.txt tick@@

**5. `ex-failed-page`** (5.8.3).

@@code ts examples/5.8/solutions/ex-failed-page/failed-page.mts@@

@@slice examples/5.8/exercises-output.txt failed-page@@

**6. `ex-replay`** (5.8.8).

@@code ts examples/5.8/solutions/ex-replay/replay.mts@@

@@slice examples/5.8/exercises-output.txt replay@@

### Interview notes

**1. Why a queue behind a port?** The feature owns the interface, so the broker can
change without it noticing (5.8.2). Follow-up, what BullMQ and memory share: the same
port and the same lines, `most at once: 3, finished: 8` on both (5.8.9). Trade-off: the
adapter bridges the gaps, hashing an id with `:` (BullMQ said `Custom Id cannot contain
:`) and polling counts for `drain()`; a port also hides what only one broker offers.
Failure mode: BullMQ's own `queue.drain()` took 2 waiting jobs to 0, so the adapter
never calls it.

**2. What does a retry need to be safe?** A handler that survives running twice: a job
is not a transaction, and a handler failing after two saves leaves two saved (5.8.2).
The key makes a client's retry one job (5.8.8). Follow-up, a permanent error: it failed
at once, `attempts 1`, with its reason, while the retryable one had `attempts 3`.
Trade-off: more attempts lengthen the wait before a job is declared failed, and
`failed()` is where an operator then looks. Failure mode: the inline import run twice
saved all six orders (`inline-import-output.txt`).

**3. How does a job know its tenant?** It is in the data, and `runAsTenant` opens the
box (5.8.4). Follow-up, a forgetful handler: on the loops it failed closed, `no tenant
in this context`. Trade-off: an envelope header suits a message that leaves the process
(Chapters 5.9 and 7.9); data is simpler here, since nothing leaves it. A job without a
tenant failed after one try; never default to one. Failure mode: on a pump the forgetful
handler served `acme` to `globex`.

**4. Cron in each instance: what goes wrong?** Every instance carries the tick, so the
task runs once for each: `started 2` (the run's parent ticks both by hand, so it shows
what two ticked instances do). Follow-up, the fix: a lease, `started 1, skipped 1`
(5.8.6); inside one process `waitForCompletion` took two overlapping runs to one (5.8.5).
Trade-off: a lease needs a shared store; Redis `SET NX PX` is recalled, verify at
redis.io. Failure mode: the skipped tick is gone, not queued.

**5. A lease or a lock?** A lease has an expiry, so a crashed holder does not block
everyone; a lock must be shared (5.8.6). Follow-up, work longer than the lease: B got in
while A worked (`true`), and A's late release deleted nothing. The clinic: lease 100 and
work 150 started a second run; lease 1000 did not (5.8.13). Trade-off: a long TTL delays
a takeover after a crash, and a short one risks the overlap above. Failure mode: a lease
is not a mutex; renewal is `ex-renew`, and a fencing token is left to Chapter 6.7.

**6. `emit` or `emitAsync`?** `emit` returned `true` before the async listener ended;
`emitAsync` waits (5.8.7). Follow-up, a throwing listener: logged, and `emit` still
returned `true`. Trade-off: `suppressErrors: false` rethrows inside the listener's own
promise, and the default hides a failure from the order's request. A listener should
enqueue a job and return. Failure mode: with it, `emit` made an unhandled rejection that
ends the process; only `emitAsync` rejected to the caller.

**7. Why `202` and a job resource?** The import takes a minute, so the client gets `202`
and a `Location` and polls `GET` (5.8.8). Follow-up, the same key twice: the same job
with `idempotent-replayed: true`; another body gave `409`. Trade-off: a webhook or SSE
saves the repeats and is named, not built; polling needs only plain requests. Failure
mode: another tenant's job answers `404`, never `403`, so existence stays hidden.

**8. Where is the idempotency claim made?** Before the first `await`, so the check and
the claim are one step (5.8.8). Follow-up, an `await` before it: 20 requests made 20
jobs; claim first made 1. Trade-off: the map lives in one process, so two instances need
a database (Chapters 6.7 and 7.3). Failure mode: a refused `add` must give the claim
back, or the client cannot retry; a replay after a restart starts a new job (an
inference, not run).

**9. What does `close()` do to waiting jobs?** The running job finishes and waiting jobs
stay waiting: memory loses them at exit, BullMQ keeps them (5.8.10, 5.8.9). A job
between two tries is failed with the closing reason (Lab A's test). Follow-up, `add()`:
refused, `the queue is closed`. Trade-off: waiting lets a stuck job hold the
process past the platform's deadline, so bound it (4.11.4). Failure mode: closed in
`beforeApplicationShutdown`, the job met `ERR_INVALID_STATE`; `SIGKILL` runs no close.

**10. Memory queue or Redis in production?** Redis, once jobs must outlive the process
or be shared: after a restart memory knew `undefined`, BullMQ `waiting` and then
`completed` (5.8.9). Follow-up, a restart: the memory jobs are gone. Trade-off: memory
needs no server and no secret; Redis is a server you run and watch; pg-boss and SQS were
named, not run. Failure mode: with no Redis the worker emitted `ECONNREFUSED`, so listen
for `error`; no-evict settings are recalled, verify at docs.bullmq.io.

@@evidence@@
examples/5.8/queue-run-output.txt :: ^(most|failed)
examples/5.8/queue-bullmq-run-output.txt :: ^bullmq, new
examples/5.8/queue-bullmq-run-output.txt :: ^waiting after
examples/5.8/queue-bullmq-run-output.txt :: ^worker with
examples/5.8/job-context-output.txt :: ^(forgetful, job for globex on|failed no)
examples/5.8/lease-run-output.txt :: ^(none|lease):
examples/5.8/scheduled-tasks-output.txt :: ^(nightly|guarded):
examples/5.8/events-output.txt :: ^(emit\(order.broken|emitAsync)
examples/5.8/async-api-output.txt :: ^late claim
examples/5.8/close-run-output.txt :: ^(add|job 2)
examples/5.8/shutdown-order-output.txt :: ^  job used
@@end@@
