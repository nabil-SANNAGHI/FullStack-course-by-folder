@@generated@@
## 5.10.16 Summary, cheat sheet, further reading, answer key

Nest adds its own logger and its own shutdown to Express. A `LoggerService`
receives the message, then the context last (Section 5.10.2). One readiness source
feeds every health route (Section 5.10.3). A process needs one signal owner, and under
the coordinator it is not Nest (Section 5.10.4). A filter that touches the Express
response breaks on Fastify; one that goes through the adapter does not (Section
5.10.5). Measure server CPU per request, not client throughput (Section 5.10.6). Boot
has a fixed cost, not a per-provider one (Section 5.10.7). `tsc` with `noCheck` ships
a type error, so check types first (Section 5.10.8). Upgrade one change at a time
under `--throw-deprecation`, and pin TypeScript (Section 5.10.9). Choose a framework
by a written record (Section 5.10.10). Lab A wired the logger, the health route and
the one signal owner (Section 5.10.11); Lab B added adapters, the image and the
upgrade checklist (Section 5.10.12). `acme-orders` now passes 669 tests and 336 Nest
tests. The through-line is that
every production concern here has one owner and one saved proof. Metrics, traces and
SLOs are Chapter 9.7; Part 06 takes the service to its first database.

### Checklist

Keep two habits from this chapter. First, print what the library does before you trust
a claim about it: which methods a reply has, how many listeners exist, what `tsc`
reported. Second, give two things that must agree one source, as the health
routes show.

When production behaves oddly, ask in this order. Who owns the signal (Section
5.10.4)? Which logger wrote the line (Section 5.10.2)? Does the route read the one
readiness source (Section 5.10.3)? Which adapter is under the filter (Section 5.10.5)?
Did the build check types (Section 5.10.8)? What did the last bump change (Section
5.10.9)?

### Interview answers

**1. What does a `LoggerService` receive?** The message, any values, then the context
last; on `error` a stack may come before the context (Section 5.10.2). Follow-up: the
recorder saw `["failed","Ctx"]`, so the context is the final string. Trade-off: an
adapter must split these parts itself. Failure mode: an adapter that stored the stack
as the context.

**2. Why can two health routes not disagree?** Both read one source, so a change moves
both (Section 5.10.3). Follow-up: a check that throws, or runs past `withTimeout`,
answers 503. Trade-off: the details route names what is wrong, so Lab A asks for a
staff token (Section 5.10.11). Failure mode: the details route without its catch.

**3. Who owns the signal?** One owner: the coordinator, with Nest as its last step
(Section 5.10.4). Follow-up: Nest ignored a second `SIGTERM` while a hook was stuck;
the coordinator exited 1. Trade-off: the hooks run in the `nest` step with no signal
name. Failure mode: two owners left two listeners, and the exit
code was not the coordinator's alone. Keep `HANDLER_TIMEOUT_MS` within
`SHUTDOWN_TIMEOUT_MS - READINESS_GRACE_MS`.

**4. Why did the filter answer 500 on Fastify?** Its reply has `code`, not `json` or
`set`, so the Express calls threw (Section 5.10.5). Follow-up: a neutral filter,
through the adapter, gave the same status and body on both. Trade-off: Express
middleware does not move across. Failure mode: a plain 404 became a 500.

**5. Is Fastify faster for your service?** Measure server CPU per request, not client
throughput (Section 5.10.6). Follow-up: throughput ran the other way, the cheapest server
looked slowest, so the generator's figure cannot rank servers. Trade-off: the gap was
tens of microseconds, and the route had no database. Failure mode: ranking servers
by the client's figure.

**6. What does starting cost?** A fixed cost and a small one per provider (Section
5.10.7). Follow-up: the profile put node internals first, then `@nestjs/core`.
Trade-off: lazy loading moves errors from start to a request. Failure mode: dividing
boot time by the count; a `preview` built 0 providers, so it times nothing.

**7. What makes an image safe?** A digest, the user `node`, production dependencies
only and an exec-form `CMD` (Sections 5.10.8, 5.10.12). Follow-up: `noCheck` reported
nothing, so run `npm run typecheck` in CI. Trade-off: a faster build checks less.
Failure mode: a development dependency the app imports.

**8. How do you upgrade Nest?** Read the six changes that touch code, run under
`--throw-deprecation`, change one thing per pull request (Section 5.10.9). Follow-up:
pin TypeScript 6.0.3; 7.1.2 was refused by the Nest CLI and `typescript-eslint`.
Trade-off: a pin needs a deliberate bump. Failure mode: a green suite and a hook that
runs in a new order.

**9. Express, Nest, Fastify or Hono?** The one a written record justifies (Section
5.10.10). Follow-up: all three passed one contract, so keep the contract as a suite.
Trade-off: switching costs the tests you wrote, not the framework. Failure mode: no
record, so each newcomer reopens the argument.

**10. What would you log at `info`?** Not Nest's boot lines: the adapter gave 2 rows
at `info` and 7 at `debug` (Section 5.10.2). Follow-up: the adapter printed
`[redacted]` for an `apiKey`. Trade-off: debug costs volume. Failure mode:
`bufferLogs` without `useLogger`, where the logger got nothing.

### Quiz answers

The quiz output, one line per item (`quiz.mts`, 5.10.15):

@@evidence@@
examples/5.10/quiz-output.txt :: ^1 
examples/5.10/quiz-output.txt :: ^2 
examples/5.10/quiz-output.txt :: ^3 
examples/5.10/quiz-output.txt :: ^4 
examples/5.10/quiz-output.txt :: ^5 
examples/5.10/quiz-output.txt :: ^6 
examples/5.10/quiz-output.txt :: ^7 
examples/5.10/quiz-output.txt :: ^8 
examples/5.10/quiz-output.txt :: ^9 
@@end@@

**1.** `["failed","Ctx"]`: the message, then the context; no stack, because `error`
was given none (Section 5.10.2).

**2.** `[REDACTED]`: in v12 `ConsoleLogger` hides the named key itself; our adapter
writes `[redacted]` (Section 5.10.2).

**3.** `HealthIndicator false, HealthIndicatorService true`: the v11 class and
`HealthCheckError` are gone (Section 5.10.3).

**4.** `0, 1, 0`: `enableShutdownHooks` adds one listener and `close` removes it, so a
coordinator must own the signal alone (Section 5.10.4).

**5.** `status code`: a Fastify reply has no `json` and no `set` (Section 5.10.5).

**6.** `.cpuprofile`: the file `--cpu-prof` writes on exit (Section 5.10.7).

**7.** `0 errors reported`, and the wrong value emitted: `noCheck` skips the type
check (Section 5.10.8).

**8.** `0 and 1`: a deprecation only warns, unless `--throw-deprecation` turns it into
an exit (Section 5.10.9).

**9.** `fastify 15, hono 0`: what each installed package declares, not a ranking
(Section 5.10.10).

### Exercise solutions

`bash examples/5.10/exercises/run-all.sh` printed these lines for the solutions. Each
starter failed first.

**1. `ex-split`** (Section 5.10.2).

@@code ts examples/5.10/solutions/ex-split/split.mts@@

@@slice examples/5.10/exercises-output.txt split@@

**Key idea:** the last string is the context; a first string with a stack shape is the
stack.

**2. `ex-ready`** (Section 5.10.3).

@@code ts examples/5.10/solutions/ex-ready/readiness.mts@@

@@slice examples/5.10/exercises-output.txt ready@@

**Key idea:** one down indicator makes the answer 503.

**3. `ex-hooks`** (Section 5.10.4).

@@code ts examples/5.10/solutions/ex-hooks/hooks.mts@@

@@slice examples/5.10/exercises-output.txt hooks@@

**Key idea:** the hooks run in order, and two owners are two listeners, not one.

**4. `ex-neutral`** (Section 5.10.5).

@@code ts examples/5.10/solutions/ex-neutral/filter.mts@@

@@slice examples/5.10/exercises-output.txt neutral@@

**Key idea:** call the adapter, never the response.

**5. `ex-profile`** (Section 5.10.7).

@@code ts examples/5.10/solutions/ex-profile/profile.mts@@

@@slice examples/5.10/exercises-output.txt profile@@

**Key idea:** self time is grouped by package; node internals and this program are
never the culprit.

**6. `ex-peer`** (Section 5.10.9).

@@code ts examples/5.10/solutions/ex-peer/peers.mts@@

@@slice examples/5.10/exercises-output.txt peer@@

**Key idea:** a peer range is a few comparators, compared as numbers, not text.

### What the mutants mean

A mutant is a planted bug; a survivor is one no test noticed. The labs ran 146 mutants
(Lab A: 133 killed, 1 hung, 12 survived) and 216 (Lab B: 210 killed, 1 hung, 5
survived); the exercises ran 232 (12 survived). A hung mutant never ends and a timeout
ends it. Read each survivor by its reason. Of the 29 survivors, 14 were equivalent or
unreachable, nine were declarations that only the type check rejects, and six were
missing tests: Lab A's `m10`, whose pattern `\s*` takes an unindented `at` line as a
stack (Section 5.10.11), and Lab B's five deleted `COPY` lines (Section 5.10.12): the
suite stays green, a build fails on two and a run on three. A green suite is evidence,
not proof.

For your own project, do the same in three steps. Plant one bug at a time in code a
test should guard. For each survivor, decide whether it is equivalent, unreachable or
a missing test. Write the test only for the third kind, and record the reason for the
others, as the labs did. A hung mutant deserves a look too: a change that stops a
process from ending is a fault a timeout catches and an assertion may not.

::: version
Every run used Node 26.15.1 (the course pin is 26.14.0), Nest 12.8.0, Terminus 12.2.1,
`@nestjs/platform-fastify` 12.8.0, Fastify 5.12.10, Express 5.3.0, Hono 5.0.7 and
TypeScript 6.0.3. The image ran on Node 26.14.0. SWC 1.16.32 was named, not run. Nest's
migration guide prose is recalled, verify at https://docs.nestjs.com/migration-guide.
:::

### What we did not verify

Nest on Fastify with Express middleware; a profile of the lab app; a database behind
the route (Part 06); more than one host; SWC (named, never run); lazy loading and
`snapshot` (recalled); `@nestjs/observe` and OpenTelemetry (registry facts only, not
run). Speed was measured on one machine, two runs each.

### Further reading

Recalled, verify each: [Nest logger](https://docs.nestjs.com/techniques/logger),
[Terminus](https://docs.nestjs.com/recipes/terminus),
[CLI](https://docs.nestjs.com/cli/overview), [migration
guide](https://docs.nestjs.com/migration-guide), [Fastify](https://fastify.dev),
[Hono](https://hono.dev), [SWC](https://swc.rs/). Read: Node v26.15.1
[cli.md](https://nodejs.org/docs/v26.15.1/api/cli.md) and
[http.md](https://nodejs.org/docs/v26.15.1/api/http.md).