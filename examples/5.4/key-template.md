@@generated@@
## 5.4.16 Summary, cheat sheet, further reading, answer key

A request crosses the edge of the program as untrusted text, and a response crosses back
as whatever the handler returned. Each crossing needs a declaration and an enforcement.
A controller declares routes, and the first match wins (5.4.2); parameter decorators say
where each value arrives, as a string unless something converts it (5.4.3); status,
headers and returns follow rules, and `@Res()` takes the answer away (5.4.4);
`StreamableFile` streams and stops with the client (5.4.5). Three shapes keep wire,
domain and stored data apart (5.4.6). A schema only declares: the pipe enforces it
(5.4.7), class-validator needs `transform` and `whitelist` (5.4.8), and the Parse pipes
check a type, not a range (5.4.9). On the way out, an explicit shape or a serializer is
the allow-list (5.4.10).
The through-line: declare at the edge, enforce with a pipe or an interceptor,
and test that the enforcement is attached (5.4.13).

```text
Routes     @Controller("x"), @Get/@Post; first match wins: `export` before `:ref`
Slots      @Param string; @Query string, a repeated key an array; @Body {} if empty
Status     @Post 201, the rest 200; @HttpCode(202); @Header; a number is text/html
Own reply  @Res() alone: no answer; @Res({ passthrough: true }) keeps the return
Stream     StreamableFile: abort destroys the source; a late failure fails the body
Shapes     wire, domain, stored; one pure mapper between each pair
Validate   schema option + pipe; a schema without the pipe: 201, nothing ran
Result     unknown keys dropped; transform: false keeps them
coded()    400 {"error":{"code":"INVALID_ORDER","message":...}}
Parse      ParseIntPipe: 007 is 7, 0x10 is 400, 101 passes; the range is the schema's
Class      ValidationPipe: transform + whitelist; forbidNonWhitelisted needs whitelist
Import     `import type` DTO: paramtypes Function, nothing runs
Serialize  map by hand or schema interceptor; @Exclude needs a class instance
Errors     400 Validation failed (...); 404 Cannot GET; 500 Internal server error; hang
Labs       A: test:nest 46; B: 64 passed, 13 skipped (npm test 669 runs first)
```

### Checklist

- Literal routes before `:ref`; a pipe on every schema parameter.
- Map every response; stream with `StreamableFile`.

### Obligations paid

A controller over a provider (5.4.2, 5.4.11), `controllers` in a module (5.4.2), the
pipe that replaced `OrderParser` (5.4.11), and the shared suite against Nest (5.4.12).

### Further reading

Fetched on 2026-12-30 (`examples/5.4/probe-reading.sh`): the [Zod docs](https://zod.dev/)
and the READMEs of
[class-validator](
https://raw.githubusercontent.com/typestack/class-validator/develop/README.md),
[class-transformer](
https://raw.githubusercontent.com/typestack/class-transformer/develop/README.md) and
[Nest](https://raw.githubusercontent.com/nestjs/nest/master/Readme.md). Shipped in the
installed packages: the typings of `@nestjs/common` and `@nestjs/core` 12.8.0. Not
fetched (blocked here), verify yourself: the Standard Schema spec at standardschema.dev,
and at docs.nestjs.com `/controllers`, `/pipes`, `/techniques/validation`,
`/techniques/streaming-files`, `/techniques/serialization`, `/techniques/versioning`,
`/openapi/mapped-types`.

::: version
Every run used Nest 12.8.0, Zod 4.6.7, class-validator 0.15.1, class-transformer 0.5.1
and TypeScript 6.0.3. Re-verify before upgrading.
:::

### What we did not verify

Fastify; guards and global pipes (5.5); a body streamed in.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.4.15):

@@text examples/5.4/quiz/quiz-output.txt@@

**1.** A `@Post` answers 201 unless `@HttpCode` says otherwise (5.4.4).

**2.** A returned number is sent as text, not JSON (5.4.4).

**3.** The first match wins, so `:ref` took `export` (5.4.2).

**4.** The `number` annotation is erased; nothing converts (5.4.3).

**5.** The schema is a declaration; without the pipe nothing ran (5.4.7).

**6.** `ParseIntPipe` converts, so `007` is 7 (5.4.9).

**7.** The pipe checks the type, not the range: 101 passed (5.4.9).

**8.** Without `transform` and `whitelist` an unknown key stays (5.4.8).

**9.** A plain object has no class metadata, so `@Exclude` never applied (5.4.10).

@@evidence@@
examples/5.4/status-output.txt :: ^(POST /t -> |GET /t/num)
examples/5.4/routes-output.txt :: ^GET /swapped
examples/5.4/params-output.txt :: ^GET /p/limit\?limit=5
examples/5.4/schema-pipe-output.txt :: ^no pipe
examples/5.4/parse-pipes-output.txt :: ^int 007
examples/5.4/limit-compare-output.txt :: ^101
examples/5.4/class-dto-output.txt :: ^default pipe
examples/5.4/class-serializer-output.txt :: ^plain
@@end@@

### Exercise solutions

`bash examples/5.4/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 91 run, 87 killed, 4 survived, 5.4.14):

**1. `routes`** (5.4.2).

@@code ts examples/5.4/solutions/ex-routes/routes.mts@@

@@slice examples/5.4/exercises-output.txt routes@@

**2. `accepted`** (5.4.4).

@@code ts examples/5.4/solutions/ex-accepted/accepted.mts@@

@@slice examples/5.4/exercises-output.txt accepted@@

**3. `patch`** (5.4.9).

@@code ts examples/5.4/solutions/ex-patch/patch.mts@@

@@slice examples/5.4/exercises-output.txt patch@@

**4. `limit`** (5.4.9).

@@code ts examples/5.4/solutions/ex-limit/limit.mts@@

@@slice examples/5.4/exercises-output.txt limit@@

**5. `export`** (5.4.5).

@@code ts examples/5.4/solutions/ex-export/export.mts@@

@@slice examples/5.4/exercises-output.txt export@@

**6. `leak`** (5.4.10).

@@code ts examples/5.4/solutions/ex-leak/leak.mts@@

@@slice examples/5.4/exercises-output.txt leak@@

### Interview notes

**1. What does a Nest controller do, and what does it leave out?** It is a class whose
methods, marked `@Get` or `@Post` under `@Controller`, bind a method and a path to a
handler; Nest reads the decorators and registers the routes (5.4.2). The rules stay in a
provider (5.3.2). Follow-up, order: the first matching route wins, so `/swapped/export`
answered `{"ref":"export"}` and `/fixed/export` answered `{"export":true}`
(`routes-output.txt`). Trade-off: a controller per feature keeps few files, one per verb
makes tiny classes; said, not measured. Failure mode: a shadowed route fails with a
plain 200 and no error; `DELETE /fixed/A-1`, with no such route, answered 404 `Cannot
DELETE /fixed/A-1`.

**2. Why does route order matter?** Routes match in declaration order, so a parameter
route declared first swallows a literal one: `GET /swapped/export` answered 200
`{"ref":"export"}`; declared after it, `export` reached `all` and `A-1` still reached
`one` (`routes-output.txt`, 5.4.2). Follow-up, wildcards and optional parts:
`/f/splat/a/b` gave `["a","b"]`, and `/f/opt` gave `{"id":null}` (`paths-output.txt`).
The fix is only the declaration order, nothing else there changed. Trade-off: order is
explicit and costs nothing, but nothing warns, so a test per literal route is the guard.
Failure mode: the wrong body with status 200, which the clinic reproduced as its second
symptom (`clinic-output.txt`, 5.4.13).

**3. Where does each request value arrive, and as what type?** `@Param` and `@Query`
give strings: `?limit=5` was `"5"`, a missing one `undefined`, a repeated key
`["1","2"]`, and `a[b]=1` stayed one literal key (`params-output.txt`, 5.4.3). `@Body`
was an object, `{}` when empty, `undefined` for `hello`. Follow-up, the annotation
`number`: erased, so nothing converted and `qty: "many"` answered 201
(`bad-input-output.txt`); a pipe converts, so `limit=5` became the number 5 (5.4.9).
Trade-off: named slots against `@Req()`, the whole request with no names, which `GET
/p/r` returned as `method` and `url`. Failure mode: trusting the annotation as if it
were a runtime check.

**4. What does `@Res({ passthrough: true })` change?** `@Res()` alone hands the reply to
you: nothing is sent unless you send it, and `forgot` got no answer in 400 ms
(`response-output.txt`, 5.4.4). With `passthrough` you set a header and still return the
value: `passthrough` answered 201 with `location=/r/A%2FB`. Follow-up, the defaults:
`@Post` 201, the rest 200, `@HttpCode(202)` and `@Header` override, and a 204 had no
body (`status-output.txt`). Trade-off: decorators first, passthrough next, the bare
`@Res()` last, because each step gives up more of what Nest does for you. Failure mode:
a hang with no error, the clinic's third symptom (5.4.13).

**5. How do you stream an export, and what if it fails halfway?** Return a
`StreamableFile`; objects became NDJSON lines (`streaming-body-output.txt`, 5.4.5). A
failure before the first chunk gave a normal 400; after it the status was already 200,
the client read the first chunk, then the body failed, and the next request answered 200
(`streamable-output.txt`). Follow-up, the abort: the source's `destroyed` went from
`false` to `true` (`abort-output.txt`). Trade-off: an array needs every row in memory; a
stream does not (said, not measured). Failure mode: a truncated body read as complete,
so a client must check how the body ended.

**6. What are the three shapes of an order, and why is one type a bug?** Wire, what the
client sent; domain, what the rules use; stored, what the table holds. The run printed
`version` 99 on the wire, none in the domain, and 1 in storage with `order_ref`, `ccy`
and `lines` as a JSON string, joined by pure mappers (`shapes-output.txt`, 5.4.6).
Follow-up, mass assignment: with one type the client's `version` reaches the store.
Trade-off: a schema, a class or an interface as the DTO; the interface leaves nothing to
run (`schema-or-class-output.txt`). Failure mode: a renamed column that breaks the wire
contract.

**7. How does Nest enforce a Standard Schema, and what silently breaks it?**
`StandardSchemaValidationPipe` runs the schema on the parameter that names it: a bad
body answered 400 `["ref: required","qty: must be 1 or more"]`, and the parsed value,
unknown keys dropped, replaced the input (`schema-pipe-output.txt`, 5.4.7). The silent
break: the schema option with no pipe answered 201 with the bad body. Follow-up, the
guard: a test that reads the binding metadata found `Bad.create parameter 0`
(`bind-guard-output.txt`, 5.4.13). Trade-off: a pipe per parameter against a global pipe
(5.5) or middleware (5.2.5). Failure mode: `transform: false` kept the extra key as
well.

**8. Schema or class-validator?** A schema is a value that runs anywhere and gives its
types by inference; class-validator reads decorators from a class and needs `transform`
and `whitelist`: the default pipe kept `extra` in a plain object, `transform` made an
instance, both dropped the key (`class-dto-output.txt`, 5.4.8). Follow-up,
`forbidNonWhitelisted` alone: a warning and 201. Trade-off: schemas reuse the Express
ones and need no metadata; classes fit `PartialType`, where `qty` 0 answered 400
(`mapped-output.txt`), at the cost of decorator metadata that `tsc` emits. Failure mode:
`import type` on the DTO made `design:paramtypes` `Function`, and the bad body answered
201 (`import-type-output.txt`).

**9. What does `ParseIntPipe` not check?** The range. It converts: `007` became 7, while
`0x10` and `abc` answered 400 `Validation failed (numeric string is expected)`; but `0`
and `101` both passed (`limit-compare-output.txt`, 5.4.9), and the schema refused both.
Follow-up, one error shape: `coded()` answered `INVALID_QUERY` with the message `limit
must be 1 to 100` (`coded-pipe-output.txt`), where the pipe's own message is Nest's
default. Trade-off: a Parse pipe for one typed value, a schema for a rule such as a
range. Failure mode: reading "validated" as "in range"; `limit=1&limit=2` was 400 for
the pipe, and the option `errorHttpStatusCode` made it 422.

**10. How do you stop a field leaking?** Never return the stored object itself: it
answered 200 with `passwordHash`, the hand-mapped route `{"id":"u1","name":"Ana"}`
(`leak-output.txt`, 5.4.10). Follow-up, the two serializers: the schema interceptor
stripped it, a list item by item, and an item that failed the schema answered 500
`Internal server error` with the detail unsent (`serializer-output.txt`); `@Exclude()`
stripped a class instance, but a plain object leaked (`class-serializer-output.txt`).
Trade-off: a mapping is an allow-list, `@Exclude` a deny-list that forgets new fields.
Failure mode: the deny-list silently passing a plain object, which the fix, a mapping or
a class instance, simply avoids.
