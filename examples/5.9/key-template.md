@@generated@@
## 5.9.16 Summary, cheat sheet, further reading, answer key

A call that leaves the process becomes a message: JSON on a wire (5.9.2). `send` asks
and waits for a reply; `emit` tells and resolves at once (5.9.3). The caller sets a
deadline, and a deadline does not stop the handler (5.9.4). A plain error reaches the
caller as `Internal server error`; a code travels only when you send one (5.9.5). The
`AsyncLocalStorage` box stays behind, so the tenant rides in an envelope (5.9.6). A
status is not a liveness check; a ping with a deadline is (5.9.7). A hybrid application
has two doors in one process (5.9.8). Redis is a broadcast, TCP a call (5.9.9). Test in
three levels, and split only for a reason (5.9.10).

Lab A put the quote service and the audit consumer into `acme-orders` (5.9.11); Lab B
added the hybrid app and the failure paths (5.9.12). Every test uses port 0, and no run
sleeps. The runs below come from the saved outputs of the chapter; each row names the
behaviour, not the timing, so no port, process id or duration appears.

```text
Wire       a Date came back as a string; a Map as {}; NaN as null; BigInt failed
Send/emit  emit resolved undefined, the log stayed [] until the gate opened
Deadline   TimeoutError; the handler finished anyway; retry(2) charged 3 times
Errors     plain Error: Internal server error; RpcException keeps its code
Context    a child process saw nothing; the envelope carried tenant and request id
Alive      status ["connected"] while a ping timed out; closed gave refused
Hybrid     inheritAppConfig ran the HTTP guard on a message; getType() fixed it
Redis      the early event was lost; send with no service timed out
Testing    handler direct; override on port 0; fake client; EADDRINUSE on a reuse
Labs       test:nest A 287, B 293; mutants A 23 of 179 and B 25 of 209 survived
Exercises  six starters fail, six solutions pass; 3 of 191 mutants survived
```

### Checklist

When a call misbehaves, ask in this order. Did it arrive (the pattern, 5.9.13)? Did it
wait (the deadline, 5.9.4)? What did the caller hear (the code, 5.9.5)? Whose tenant
was it (the envelope, 5.9.6)? Is the other side up (the ping, 5.9.7)? Was it repeated
(the key, 5.9.4)? Each question has one saved row above.

- Send a deadline, a code, a tenant and a key with every message.
- Ping the service; never trust a status. Use port 0 in tests.
- Name the pattern exactly: a typo gave `no matching message handler` (5.9.13).
- Decide `send` or `emit` by who needs the answer, not by habit (5.9.3).
- Make every handler safe to run twice: retries and redelivery repeat it (5.9.4).
- Close the client and the service; count sockets to prove it (5.9.7, 5.9.10).

### Obligations paid

The idempotency key of 5.8.8 is the fix for a retried charge (5.9.4, 5.9.13), and the
tenant box of 5.6.7 crosses the wire in the envelope (5.9.6). Queues stay with Chapter
5.8. Kafka, gRPC, brokers and delivery guarantees are left to Chapter 7.9.

### Further reading

The Node pages ([async context](https://nodejs.org/api/async_context.html) and
[net](https://nodejs.org/api/net.html)) were fetched on the planning day. The Nest and
Redis pages were not reachable then and the author has not re-read them; verify each:
[microservices basics](https://docs.nestjs.com/microservices/basics),
[Redis transport](https://docs.nestjs.com/microservices/redis),
[exception filters](https://docs.nestjs.com/microservices/exception-filters),
[hybrid application](https://docs.nestjs.com/faq/hybrid-application) and the
publish/subscribe page of the [Redis documentation](https://redis.io/docs/). The fetch
log is `examples/5.9/plan-probes/10-reading-output.txt`.

::: version
Every run used Node 26.15.1 (the course pin is 26.14.0), Nest 12.8.0,
`@nestjs/microservices` 12.8.0 and TypeScript 6.0.3; the Redis run used `ioredis` 6.2.0
and a throwaway Redis server 7.0.15.
:::

### What we did not verify

Kafka, MQTT, NATS, RabbitMQ and gRPC (named, never run); Redis persistence and
delivery guarantees; two hosts; TLS on TCP; a service behind a load balancer; a
clock-based deadline. The run of `expiresAt` in `ex-deadline` held the clock as a
number, so that check read no real time; a client deadline under heavy load was not run.
The Redis runs used a throwaway server on a free port; a managed Redis, a password and a
cluster were not tried.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.9.15):

@@text examples/5.9/quiz-output.txt@@

**1.** `[]`: `emit` resolved before the slow handler ended (5.9.3).

**2.** `string`: a `Date` crosses as JSON text (5.9.2).

**3.** `Internal server error`: the message of a plain `Error` stays home (5.9.5).

**4.** `INVALID_INPUT`: a coded `RpcException` sends its code (5.9.5).

**5.** `nothing`: the box follows only calls made inside `run`; the handler starts from
the socket (5.9.6).

**6.** `rpc`: the guard sees a message, not HTTP (5.9.5).

**7.** `EADDRINUSE`: the port is taken (5.9.10).

**8.** `3 tries, 3 side effects`: a retry repeats the call (5.9.4).

**9.** `ECONNREFUSED`: nothing listens after `close()` (5.9.7).

### Exercise solutions

`bash examples/5.9/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 191 run, 188 killed, 3 survived, 5.9.14):

**1. `ex-ready`** (5.9.7).

@@code ts examples/5.9/solutions/ex-ready/readiness.mts@@

@@slice examples/5.9/exercises-output.txt ready@@

**2. `ex-version`** (5.9.6).

@@code ts examples/5.9/solutions/ex-version/envelope.mts@@

@@slice examples/5.9/exercises-output.txt version@@

**3. `ex-retry`** (5.9.4).

@@code ts examples/5.9/solutions/ex-retry/retrying.mts@@

@@slice examples/5.9/exercises-output.txt retry@@

**4. `ex-codes`** (5.9.5).

@@code ts examples/5.9/solutions/ex-codes/translate.mts@@

@@slice examples/5.9/exercises-output.txt codes@@

**5. `ex-dedupe`** (5.9.3, 5.8.8).

@@code ts examples/5.9/solutions/ex-dedupe/consumer.mts@@

@@slice examples/5.9/exercises-output.txt dedupe@@

**6. `ex-deadline`** (5.9.4, 5.9.6).

@@code ts examples/5.9/solutions/ex-deadline/deadline.mts@@

@@slice examples/5.9/exercises-output.txt deadline@@

### Interview notes

**1. What stops being free when a call leaves the process?** Memory, types and the
box (5.9.2, 5.9.6). Follow-up, how it crosses: as JSON, so a `Date` is a string; the
tenant rides in an envelope. Trade-off: the wire is explicit, and each crossing costs
a field. Failure mode: a `BigInt` could not be serialised, and the caller heard
`Internal server error`; the fixed value crossed as a string.

**2. `send` or `emit`?** `send` when the caller needs the answer; `emit` when it only
tells (5.9.3). Follow-up: `emit` resolved `undefined`. Trade-off: `emit` never waits,
so it never hears a failure. Failure mode: `emit` to no handler resolved too, and `send`
to an event pattern got no real reply; the log after it still showed the two handlers of
the event.

**3. Does a client timeout stop the handler?** No: `TimeoutError`, and the handler
finished (5.9.4). Follow-up, a retry: `retry(2)` made 3 charges, so the service needs
a key. Trade-off: retrying buys availability and costs repeats. Failure mode: with no
deadline the call stayed pending, and a retry with one key made 1 charge, not 3.

**4. What does the caller hear of a plain `Error`?** `Internal server error`, so
internals stay home (5.9.5). Follow-up, the fix: an `RpcException` with a code, turned
back into an `AppError` by a table (`ex-codes`). Trade-off: a code is a contract
to keep. Failure mode: the wrapper turned a plain reply into a `bug`, and a coded one
into an `AppError` with `retryable` false.

**5. Why does `AsyncLocalStorage` not reach the handler?** A box follows the calls made
from inside `run`; the handler is started by the service's socket read, and the tenant
is not in the packet, so it is empty even in one process (5.9.6). Follow-up, the fix:
seal the tenant into the envelope and open it on arrival; no tenant failed closed,
`NO_TENANT`. Trade-off: a field on every message, and a hook pair (5.9.6) can write it
once instead of each caller; with no box the packet was `null`. Failure mode: the child
saw `nothing`, with a counter restarted at 1.

**6. How do you know the other service is alive?** Ping it with a deadline
(5.9.7). Follow-up, stuck, not down: `down: timeout` while the status said
`["connected"]`; closed gave `down: refused`. Trade-off: a ping costs a round trip and
needs a deadline of its own, or a stuck service holds the check too. The restart then
showed `connected` a second time. Failure mode: trusting the status; after the restart
the same check said `up` again.

**7. What does `inheritAppConfig` change?** The HTTP guards and filters apply to
messages too (5.9.8). Follow-up: the guard threw a `TypeError` on a message; check
`getType()`. Trade-off: one pipeline, but each guard must know both doors. Failure
mode: the message failed with `Internal server error`.

**8. What does Redis promise over TCP?** Less: a message goes to whoever listens now
(5.9.9). Follow-up, a missing subscriber: the early event was lost, and `send` with no
service timed out. Trade-off: many services, no delivery promise; use a queue
(5.8.9) for work. Failure mode: with two services, both handled one `send`, and the
caller got one reply.

**9. Which two test levels need no socket?** Calling the handler directly, and a fake
client (5.9.10). Follow-up, why port 0: a fixed port gave `EADDRINUSE`. Trade-off:
direct is fast and skips the wire, so the serialisation of 5.9.2 is untested; level 2
proves it, while a fake client (level 3) answered `n = 1` and `n = -1` with no socket at
all. Failure mode: a client left open kept 1 socket on the service; after `close()` it
was 0.

**10. When should you not split a module out?** Without a different scaling need,
release cadence or failure domain (5.9.10). Follow-up, the price: a deadline, a code,
an envelope and a health check. Trade-off: a hybrid app has two doors, one restart.
Failure mode: a module split without a reason still pays for all four.

@@evidence@@
examples/5.9/first-service-output.txt :: ^(typeof at|big, caller hears)
examples/5.9/patterns-output.txt :: ^(emit res|log [rw]|emit to no)
examples/5.9/client-output.txt :: ^(with a deadline|handler finished|retry twice)
examples/5.9/clinic-output.txt :: ^(a. no|e\.)
examples/5.9/errors-output.txt :: ^(plain Error|RpcException coded|wrapper)
examples/5.9/envelope-output.txt :: ^(A. child|B. open|C. )
examples/5.9/alive-output.txt :: ^(check,|status after the re)
examples/5.9/hybrid-output.txt :: ^(message, no token|cause)
examples/5.9/redis-transport-output.txt :: ^(events h|two services: h|send w)
examples/5.9/testing-output.txt :: ^(1 |2 second|2 sockets)
@@end@@
