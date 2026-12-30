@@generated@@
## 5.6.16 Summary, cheat sheet, further reading, answer key

Configuration is read once, validated, and fails the start by naming a key, never a
value (5.6.2). A namespace made by `registerAs` is typed; `get("a.b")` is not (5.6.3).
The real environment beats a file, and `validate` leaks into `process.env`, so a test
passes a `load` closure (5.6.4). A request context is delivered by request scope, which
rebuilds the chain, or by `AsyncLocalStorage`, which does not (5.6.5 to 5.6.7). The
tenant comes from the principal a guard verified (a stub here), and the header may only
agree (5.6.8). A prefix needs its separator, and isolation tests need colliding ids
(5.6.9, 5.6.10).

```text
Config     validate throws at boot, naming keys; get("PROT") undefined, getOrThrow throws
Namespace  registerAs, .KEY, ConfigType: typed; get("a.b") is any; freeze the result
Layers     real env beats the file; validate wrote process.env and it stayed
Hermetic   ignoreEnvFile + skipProcessEnv + a load closure over an env argument
Scope      REQUEST rebuilds the chain (22 objects for 20 links); global guard: no boot
Order      a request-scoped constructor ran before the guard: read the tenant late
Box        middleware makes it, guard fills once; an interceptor run missed the filter
Tenant     principal decides; lying header 403 TENANT_MISMATCH, closed tenant DISABLED
Provider   prefix "t-a:"; lazy list; the body's tenantId is data; no tenant fails closed
Registry   dotted id, path, cap, bad JSON, unknown key refused at boot; Object.hasOwn
Isolation  two tenants, one reference, both ways, plus t-a against t-ab
Weak       oneTenant, vacuous and fixture passed leaking code
Structure  self:paramtypes saw an injected raw token, not a file import
Cost       order only: request-1 < request-5 < request-20; no duration asserted
Labs       test:nest A 123, B 125; mutants A 17 of 185 and B 15 of 62 survived
```

### Checklist

- Validate at start with a schema; read namespaces by `.KEY`; tests pass a `load` closure.
- Fill the box once in the guard; test with two tenants, one id starting with the other.

### Obligations paid

`ConfigModule` for the plain `CONFIG` provider (5.6.2 to 5.6.4, 5.6.11), request
scope's measured cost (5.6.6, 5.6.12), the tenant from the token and the filter's
`tenantId` (5.6.8, 5.6.11), and the comparison of context options (5.6.5 to 5.6.7).

### Further reading

Tried on 2026-12-30 (`examples/5.6/probe-reading.sh`, saved twice, identical):
[Node's async context page](https://nodejs.org/api/async_context.html) and the READMEs
of [`@nestjs/config`](https://raw.githubusercontent.com/nestjs/config/master/README.md)
and [`nestjs-cls`](https://raw.githubusercontent.com/Papooch/nestjs-cls/main/README.md)
answered 200; I did not read their bodies, so they are recalled, verify.
`docs.nestjs.com` and `papooch.github.io` answered 000 (blocked here); recalled,
verify at docs.nestjs.com `/techniques/configuration`,
`/fundamentals/injection-scopes`, `/recipes/async-local-storage` and
`/faq/request-lifecycle`, and at `https://papooch.github.io/nestjs-cls/`.

::: version
Every run used Node 26.14.0, Nest 12.8.0, `@nestjs/config` 12.1.2, RxJS 7.8.2 and Zod
4.6.7.
:::

### What we did not verify

`nestjs-cls` installed; `ContextIdFactory` (5.3.8); `enterWith` (4.7.10); Fastify; real
authentication (Part 08); a leak through a cache, a log line or a queue message.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.6.15):

@@text examples/5.6/quiz/quiz-output.txt@@

**1.** `undefined`: a typo travels on (5.6.2).

**2.** The message names the key, not a value (5.6.2).

**3.** `Feature` cannot see `ConfigService` without `isGlobal` (5.6.2).

**4.** `"3700"`: `validate` copied it into `process.env`, as a string (5.6.4).

**5.** `"9999"`: the real environment beats the file (5.6.4).

**6.** None at boot, one chain per request (5.6.5).

**7.** `-`: the interceptor's `run` did not reach the filter (5.6.7).

**8.** 403: the header only agrees with the principal (5.6.8).

**9.** Both keys: `t-a` is a prefix of `t-ab` (5.6.9).

### Exercise solutions

`bash examples/5.6/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 200 run, 170 killed, 30 survived, 5.6.14):

**1. `tenant-id`** (5.6.2).

@@code ts examples/5.6/solutions/ex-tenant-id/tenant-id.mts@@

@@slice examples/5.6/exercises-output.txt tenant-id@@

**2. `schema`** (5.6.2).

@@code ts examples/5.6/solutions/ex-schema/schema.mts@@

@@slice examples/5.6/exercises-output.txt schema@@

**3. `principal`** (5.6.5).

@@code ts examples/5.6/solutions/ex-principal/principal.mts@@

@@slice examples/5.6/exercises-output.txt principal@@

**4. `collide`** (5.6.10).

@@code ts examples/5.6/solutions/ex-collide/collide.mts@@

@@slice examples/5.6/exercises-output.txt collide@@

**5. `body-limit`** (5.6.9).

@@code ts examples/5.6/solutions/ex-body-limit/body-limit.mts@@

@@slice examples/5.6/exercises-output.txt body-limit@@

**6. `break`** (5.6.10).

@@code ts examples/5.6/solutions/ex-break/break.mts@@

@@slice examples/5.6/exercises-output.txt break@@

### Interview notes

**1. Why validate configuration at start?** A short token failed the boot with
`ConfigError` naming `API_TOKEN`, not its value: `message holds "abc": false` (5.6.2).
The throw stops `NestFactory.create` before any request is served. Follow-up, what may
the message hold: keys, never values, so a log names the wrong setting and keeps the
secret out. Trade-off: `validate` reuses `loadConfig`; `validationSchema` is less code
but the library's message. Failure mode: the typo
`get("PROT")` returned `undefined` and a default hid it, so the bad value travels to a
late failure; `getOrThrow` names the key. In `serve-nest.mts` the same error still ends
the process with exit 2 (`config-refuse`).

**2. `ConfigModule` or `process.env` in a service?** `ConfigModule` validates once and
the service gets typed values; a service reading `process.env` repeats the typo problem
everywhere, with no shared failure at start and no single place to look (5.6.2).
Follow-up, the hazard: `validate` wrote `LEAK` into `process.env` and it was still there
after `app.close()` (5.6.4). Trade-off: the real environment beat the file's
`PORT=3000`; `override: true` reversed it. Failure mode: `skipProcessEnv` stopped the
fallback read but not that write; only a `load` closure left `undefined`, so a test
passed after another, then failed alone, a failure that depends on test order. The next
test then reads that leftover value.

**3. What does `registerAs` give you?** A namespace with a `.KEY` token,
`CONFIGURATION(http)`, and `ConfigType` makes `@Inject(http.KEY)` typed (5.6.3).
Follow-up, typed injection: `port` was a number, but `get("http.port")` is `any`, so
`loose.toUpperCase is not a function` appeared only when run. Trade-off: a token each,
against nothing to inject. Failure mode: the object is shared and not frozen, so
`Second` saw port 9999 after `First` set it; a frozen result threw `TypeError`, and a
namespace nobody loaded stopped the boot naming `CONFIGURATION(http)`, while
`forFeature` supplies it to a module that is not global. The factory ran once, however
many consumers read it.

**4. What does `Scope.REQUEST` cost, and what does it break?** Three requests built
`Tenant`, `Repo` and `Deep` three times each, `Plain` not at all (5.6.5). Follow-up, a
global guard: injecting `Tenant` into an `APP_GUARD` did not boot; marking guard and
interceptor `Scope.REQUEST` booted but rebuilt `Plain` per request. Trade-off: a chain
of 20 built 22 objects, ordered `request-1 < request-5 < request-20`, a ratio never
claimed (5.6.6; 5.6.12 prints ratios of two runs). Failure mode: the
constructor ran before the guard and saw `who=-`, so a value the guard sets is not there
yet; read it late, never in a constructor.

**5. `AsyncLocalStorage` or request scope?** The box built no objects while the chain of
20 built 22; a global enhancer fails at boot, a constructor that reads too early fails
at run time (5.6.5, 5.6.6). Follow-up, who fills it: a middleware makes the empty box
and the guard fills it once; a second `resolve` threw `already resolved as acme`
(5.6.7). Trade-off: `als` beat `baseline` in all four saved runs, which is noise, so
choose by the table, not speed. Failure mode: a singleton field written per request was
right fewer than 60 times of 60; the box was right 60 of 60.

**6. Where is the tenant resolved?** In a guard, from the principal, because a
middleware runs before the guards and a request-scoped provider builds before them, so
neither can use it at build time (5.6.8). Follow-up, why not the header: `tok-ana` with
`t-globex` was served `orders of t-globex` by a middleware that believed it, and refused
403 `TENANT_MISMATCH` by the guard. Trade-off: the header is a claim the guard can
check. Failure mode: a default tenant, which would serve a stranger someone's data; the
rule is fail closed. `tok-old` got 403 `TENANT_DISABLED`, and no token got 401 first.
Part 08 replaces the stub principal.

**7. What must a tenant isolation test include?** Two tenants, the same reference, both
directions, and the export (5.6.10). Follow-up, what it cannot prove: `no-separator`
passed `read`, `overwrite` and `list`, and only `collide` (`t-a` against `t-ab`) failed
it. Trade-off: examples prove cases, a generated id is a property test, and each case
costs a line. Failure mode: the weak tests `oneTenant`, `vacuous` and `fixture` passed
every leaking variant; the structural guard saw `Injects` take the raw token yet missed
`Imports`, which read two lines of both tenants. A cache, a log line or a queue message
is untested. Chapters 5.7 and 6.8 return.

**8. Prefix, schema or database per tenant?** A prefix stored `t-acme:PO-1` and
`t-globex:PO-1`, and each tenant listed only its own (5.6.9). Follow-up, the separator:
prefix `t-a` listed `[t-a:PO-1 t-ab:PO-9]`, while `t-a:` listed one key
(`clinic-output.txt`, 5.6.13). Trade-off: a prefix costs a wrapper and shares one
failure domain; a directory, schema or database isolates harder and costs more
(Chapter 6.8).
Failure mode: an order whose body said `t-globex` was stored for `t-acme`, since the
body is data; an eager `list` returned `[]` when a reader came a turn late, after
`createInterface` had started reading. Dots are barred in ids because the path lookup
splits them.

**9. How is configuration kept hermetic in a test?** `ignoreEnvFile`, `skipProcessEnv`
and a `load` closure over an `env` argument, which is why `loadConfig(env)` takes one
(5.6.4). Follow-up, `load`: after `validate` the next app read `TENANT_MODE=strict`;
after a closure it read `undefined` (`clinic-output.txt`, 5.6.13). Trade-off: the host
must pass the environment, against nothing global, which is the cheaper side in a test.
Failure mode: a missing file is ignored without a word, so the schema is the only check;
Lab A tests that a `.env` in the working directory is never read (5.6.11). Build the
module from a fixture and nothing leaks.

**10. What does the box not cross?** An interceptor's `run` reached the handler
(`handler=acme`) but the filter read `-`, and on `/nowhere` no guard ran, so the box was
empty (5.6.7). Follow-up, an interceptor's run: the cause is not claimed, only the
observed result; fill once in the guard, with the middleware making the box. Trade-off: a
middleware sees every route, a guard knows the caller, an interceptor's `run` did not
reach the filter. Failure mode: logs saying `unknown`, and a job in a queue, which
carries the tenant itself, since no box crosses a process (Chapters 5.8 and 5.9).

@@evidence@@
examples/5.6/config-module-output.txt :: ^short token
examples/5.6/layers-output.txt :: ^validate: LEAK :: 1
examples/5.6/register-as-output.txt :: ^misuse
examples/5.6/request-context-output.txt :: ^A 3 x /deep
examples/5.6/scope-cost-output.txt :: ^order of the median
examples/5.6/als-in-nest-output.txt :: ^interceptor run: /t/boom
examples/5.6/resolving-the-tenant-output.txt :: ^tok-ana /o t-globex
examples/5.6/isolation-tests-output.txt :: ^no-separator
examples/5.6/clinic-output.txt :: ^e\. prefix
@@end@@
