@@generated@@
## 5.5.16 Summary, cheat sheet, further reading, answer key

A request meets six elements in a fixed order, and each answers one question: middleware
for every request, a guard for "may it", a pipe for "is this input right", an
interceptor around the handler, and a filter for every failure (5.5.2 to 5.5.9). The
rule that holds them: bind once, globally, with `APP_*` providers, and fail closed
(5.5.4, 5.5.10). A guard reads metadata, never a path (5.5.5). An interceptor sees an
Observable, which is cold (5.5.6), and `timeout` stops waiting, not working (5.5.7).
Each element can be missing silently, so test that it is attached (5.5.13).

```text
Order      middleware, guard, interceptor in, pipe, handler, interceptor out, filter
Binding    global, controller, method, parameter; APP_GUARD ran before useGlobalGuards
Middleware forRoutes("{*splat}") saw the 404; forRoutes(Controller) did not
Guard      false 403; UnauthorizedException 401; no route, no guard (404)
Fail shut  one APP_GUARD + @Public(); @UseGuards alone left a route open
Metadata   getAllAndOverride method then class; getAllAndMerge joins arrays
Rx         cold: nothing runs until subscribed; retry(2) is 3 runs
Intercept  code before handle() is "before", map/tap "after"; no handle(): stale answer
Deadline   timeout: 503 TIMEOUT, the handler still finished
Pipe       4 of 6 parameters piped; return value or the parameter vanishes
Filter     last registered matching is checked first; register the catch-all first
Testing    useExisting + overrideProvider; build test apps from the real module list
Labs       A: test:nest 77 pass, 13 skipped; B: 100 pass (npm test 669 runs first)
```

### Checklist

- One global guard, `@Public()` for the exceptions; the catch-all filter registered first.
- Bind with `APP_*` and `useExisting`; test the order and the guard's existence.

### Obligations paid

Guards and a global pipe (5.5.4, 5.5.8), `PipelineModule` (5.5.11), and the 13 skipped
cases of the shared suite, now passing (5.5.12).

### Further reading

Fetched on 2026-12-30 (`examples/5.5/probe-reading.sh`): the READMEs of
[RxJS](https://raw.githubusercontent.com/ReactiveX/rxjs/master/README.md) and
[Nest](https://raw.githubusercontent.com/nestjs/nest/master/Readme.md). Shipped in the
installed packages: the typings of `@nestjs/core` 12.8.0 and `rxjs` 7.8.2. Not
fetched (blocked here), recalled, verify at `https://rxjs.dev/guide/overview` and at
docs.nestjs.com `/faq/request-lifecycle`, `/guards`, `/interceptors`, `/pipes`,
`/exception-filters`.

::: version
Every run used Nest 12.8.0, RxJS 7.8.2, Express 5.3.0 and Zod 4.6.7. Re-verify before
upgrading.
:::

### What we did not verify

Fastify; RPC and WebSocket contexts (5.9); real authentication (Part 08); several
interceptors on `StreamableFile`; a global filter or interceptor in a testing module;
the `HEAD` and `OPTIONS` rows.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.5.15):

@@text examples/5.5/quiz/quiz-output.txt@@

**1.** The elements run in that order, the handler's result returning through the
interceptor (5.5.2).

**2.** A guard returning `false` becomes a `ForbiddenException` (5.5.4).

**3.** A thrown `UnauthorizedException` carries its own status (5.5.4).

**4.** No route matched, so no guard ran (5.5.4).

**5.** `getAllAndMerge` joins the method's array, then the class's (5.5.5).

**6.** The first run plus two retries (5.5.7).

**7.** The last registered matching filter is checked first (5.5.9).

**8.** `overrideGuard` does not replace an `APP_GUARD` `useClass` (5.5.10).

**9.** `@Req()` is not piped; `id`, `q`, `@Query()` and `@Verb()` are (5.5.8).

@@evidence@@
examples/5.5/guards-output.txt :: ^  GET /nowhere
examples/5.5/metadata-output.txt :: ^    merge=\["staff","shopper"\]
examples/5.5/interceptors-output.txt :: ^  handler calls
examples/5.5/filter-order-output.txt :: ^useGlobalFilters\(AnyHttp, All\), http
examples/5.5/binding-output.txt :: ^overrideGuard
examples/5.5/pipes-output.txt :: parameters piped
@@end@@

### Exercise solutions

`bash examples/5.5/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 154 run, 137 killed, 17 survived, 5.5.14):

**1. `public`** (5.5.4).

@@code ts examples/5.5/solutions/ex-public/public.mts@@

@@slice examples/5.5/exercises-output.txt public@@

**2. `order`** (5.5.2).

@@code ts examples/5.5/solutions/ex-order/order.mts@@

@@slice examples/5.5/exercises-output.txt order@@

**3. `envelope`** (5.5.7).

@@code ts examples/5.5/solutions/ex-envelope/envelope.mts@@

@@slice examples/5.5/exercises-output.txt envelope@@

**4. `refpipe`** (5.5.8).

@@code ts examples/5.5/solutions/ex-refpipe/ref-pipe.mts@@

@@slice examples/5.5/exercises-output.txt refpipe@@

**5. `domain`** (5.5.9).

@@code ts examples/5.5/solutions/ex-domain/domain.mts@@

@@slice examples/5.5/exercises-output.txt domain@@

**6. `deadline`** (5.5.7).

@@code ts examples/5.5/solutions/ex-deadline/deadline.mts@@

@@slice examples/5.5/exercises-output.txt deadline@@

### Interview notes

**1. In what order does a request meet the six elements, and where does `APP_GUARD`
run?** Middleware, guards, interceptors in, pipes, the handler, interceptors out in
reverse, and the filter only on a failure (5.5.2). The recording wrote the decorators
pipes first and guards last, yet a guard ran first. Follow-up: `APP_GUARD` ran before
`useGlobalGuards` (`order-output.txt`, 5.5.10). Within guards, interceptors and pipes,
global ran before controller before method. Trade-off: the order is fixed, so you choose
a binding level, not a position. Failure mode: `/nowhere` matches no route, so only
middleware and the global filter ran; no guard or interceptor saw it.

**2. Middleware or guard for authentication?** A guard, when the answer depends on the
handler: it gets the `ExecutionContext`, so `getHandler()`, `getClass()` and
`switchToHttp().getRequest()` are in reach, and `@Public()` is readable through
`Reflector` (5.5.4). Middleware has no context (5.5.3). Follow-up, what a guard reads:
the class, the method and the request, and it set `request.principal`. Trade-off:
`{*splat}` middleware ran on the 404 and on `POST /health`, while a guard never saw
`/nowhere` (`middleware-output.txt`, `guards-output.txt`). Failure mode:
`forRoutes(Plain)` skipped the 404, so a request id bound that way was missing exactly
when debugging (`clinic-output.txt`). Choose middleware for what every request needs,
even a rejected one.

**3. When is a refusal 401 and when 403?** A thrown `UnauthorizedException` answers
401, "who are you"; a guard returning `false` answers 403, "you may not" (5.5.4).
`/orders` without a token gave 401; `tok-bo` on `/orders/export` gave 403
(`guards-output.txt`). Follow-up, the body: one code, `UNAUTHENTICATED`, for a missing
and an unknown token (`tok-nope`) alike, so the answer does not reveal which part
failed. Trade-off: 401 for identity, 403 for permission, and the guard owns both.
Failure mode: returning `false` for a missing token answered 403 on `/falsy`, so a
client could not tell an expired login from a forbidden one.

**4. What does "fail closed" mean for a guard?** A missing login refuses: one global
`APP_GUARD` covers every route and `@Public()` is the exception (5.5.4). Follow-up,
`@Public()`: metadata read with `getAllAndOverride`, so a method marked `false` beat a
public class (`ex-public`, 5.5.14). Opting in fails open: `@UseGuards` on one
controller left `/forgotten` answering 200 "served to anyone" (`guards-output.txt`).
Trade-off: default deny costs a `@Public()` on each open route, such as
`/orders/health`. Failure mode: metadata is a promise only a guard keeps; `@Staff()`
on `/bare` with no guard was served to anyone (`metadata-output.txt`, 5.5.5), which a
test of the guard's existence catches.

**5. `getAllAndOverride` or `getAllAndMerge`?** On `/shop/both` the method had
`["staff"]` and the class `["shopper"]`: `get` read one target each,
`getAllAndOverride` returned `["staff"]` and `getAllAndMerge` returned
`["staff","shopper"]`, the method's value first (`metadata-output.txt`, 5.5.5).
Follow-up, a class mark: on `/shop/class-only` override fell back to `["shopper"]`, so
`tok-ana` got 403. Trade-off: override lets a method narrow a class rule, as
`ex-public` did (5.5.14); merge also joins arrays, so it suits a list that accumulates
from both levels. Failure mode: reading one target alone; `get(class)` was `undefined`
on `/orders/export`, and a guard that treats `undefined` as "no rule" allows every
known token; the global guard refuses only a stranger.

**6. What does an interceptor see that middleware cannot?** The handler's identity and
result: `Logging` named `Orders.list` from the context, and `map` got `{"total":3}`
before the envelope wrapped it (`interceptors-output.txt`, 5.5.7). Follow-up, nobody
subscribes: an Observable is cold, so a piped chain printed `runs=0` until something
subscribed (`rxjs-minimum-output.txt`, 5.5.6). Trade-off: middleware sees every URL,
even a 404, while an interceptor sees only routes that match, and a decorator wraps
one method by hand. `Logging`, listed first, was outermost: `before`, then `map`, then
`after`. Failure mode: an interceptor that never calls `handle()` answered `total: 0`
with `handler ran: false`, a wrong value and no error.

**7. Does an interceptor see a pipe's error or a guard's refusal?** It sees the
pipe's: `GET /orders/page?n=x` reached the error path as a `BadRequestException`
(`interceptors-output.txt`). It never sees the guard's refusal (5.5.2, 5.5.7). Follow-up,
why: guards run before interceptors and pipes run inside them (5.5.2); the refused
request in the order run recorded the guards, then `filter:method`, with no
interceptor line. Trade-off: a logging interceptor logs only requests that got past
the guards. Failure mode: that blind spot, which the filter closes by logging every
rejection: the lab demo wrote `request rejected` rows for refused requests and
`handled` for the 200s (`lab-b-demo-output.txt`).

**8. Two global filters match: which answers?** The last one registered is checked
first (5.5.9). With `useGlobalFilters(AnyHttp, All)` an HTTP error was answered by
`All`; with the order swapped, by `AnyHttp` (`filter-order-output.txt`). Follow-up,
what is shadowed: the specific filter, now dead code for HTTP errors; the fix is to
register the catch-all first. `APP_FILTER` behaved alike. Trade-off:
`useGlobalFilters` beat `APP_FILTER`, and a method filter handled only its own
exception, leaving the rest to the global one. Failure mode: a 400 that `AnyHttp`
should own was answered by `All`, with no warning (`clinic-output.txt`, 5.5.13). A
plain `Error` reached `All` in both orders.

**9. `APP_GUARD` or `useGlobalGuards`?** `APP_GUARD` is built by Nest with injection:
`Clock` reached the guard and the route answered 200, but `useGlobalGuards(new
NeedsClock())` got none and answered 403 (`binding-output.txt`, 5.5.10). Follow-up, a
testing module: a guard set with `useGlobalGuards` answered 403 in the real app and 200
in the testing app (`clinic-output.txt`, 5.5.13), while the `APP_GUARD` still answered
403. Trade-off: `overrideGuard` on a `useClass` binding left 403;
`useExisting` plus `overrideProvider` gave 200, so bind with `useExisting` when a test
must swap it. Providers under one token ran in list order (`multiple-output.txt`).
Failure mode: a test app without `PipelineModule` answered 201 to a body with no
`ref`; build test apps from the production module list.

**10. What does `timeout` do to the work?** It stops waiting, not working (5.5.6). The
deadline answered 503 `TIMEOUT`, and `handler finished after the answer: true`
(`interceptors-output.txt`, 5.5.7). Plain RxJS showed it too: `work finished yet:
false`, later `true`. Follow-up, the fix: an idempotency key (3.7.9) or an abort
signal, recalled, verify at the Nest interceptors page; the lab's handler is not
cancelled either (5.5.12). Trade-off: `retry(2)` ran the handler three times, so retry
only work that is safe to repeat, and place `timeout` before `catchError`. Failure
mode: a double write, since a client that retries after the 503 stores the order
twice.
