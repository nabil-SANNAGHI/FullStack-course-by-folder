@@generated@@
## 5.3.16 Summary, cheat sheet, further reading and answer key

A container builds the object graph from declarations: constructor types and tokens
say what a class needs, providers say how to make it (5.3.2, 5.3.5). Nest reads those
types from metadata that only a `tsc` build emits (5.3.3); `tsx` booted the app and
injected nothing. Modules bound what is visible (5.3.6) and take options through
`forRoot` and `register` (5.3.7); scopes decide how many instances exist (5.3.8); hooks
order startup and shutdown (5.3.9); `overrideProvider` replaces one part in a test
(5.3.10). Lab A (5.3.11) and Lab B (5.3.12) took `test:nest` to 34.

The through-line: declare it, and the container builds, bounds, orders and replaces it.
Chapter 5.4 runs the shared suite against this app; Chapter 5.10 compares hook order.

```text
Container  reads each class's needs, builds each part once, in order; a loop fails
Build      experimentalDecorators + emitDecoratorMetadata; tsc emits .mjs; node runs it
tsx        ran the app and injected nothing: design:paramtypes undefined, 500
Metadata   Billing ["Clock"]; an interface is Object; no decorator: undefined
Token      class, string or Symbol; interface needs @Inject(TOKEN); a typo fails at boot
Forms      useClass, useValue, useFactory, useExisting; alias built 1, useClass copy 2
Modules    exports to share; the error names the asking module; @Global: no import
Dynamic    forRoot one config, register many; each call a module instance, built 2
Scopes     DEFAULT 1; REQUEST 3 per 3 requests, bubbles up; TRANSIENT one per consumer
Cycle      class-typed: ReferenceError at definition; token cycle: forwardRef; or a third
Hooks      init(): onModuleInit, onApplicationBootstrap; close(): onModuleDestroy,
           beforeApplicationShutdown, onApplicationShutdown; listen(): none after init()
Signal     enableShutdownHooks(["SIGTERM"]) runs the close hooks; no switch, none ran
Testing    createTestingModule({ imports }).overrideProvider(T).useValue(x).compile()
Errors     can't resolve dependencies of the X (?): no provider, no export, no token
Boot       abortOnError default: exit 1; get() of REQUEST: "marked as a scoped provider"
Labs       A: 14 tests; B: test:nest 34, 124 mutants run, 13 alive (npm test 669 first)
```

### Checklist

- Build with `tsc`; a token for every interface; read a boot error's first line.
- Export what a neighbour needs; override every real resource in a test.
- Enable shutdown hooks where a signal ends the process.

### Obligations paid

Wiring (5.3.2), decorators and `tsx` (5.3.3), Nest against Express (5.3.4), hook names
(5.3.9), Nest under `startApp` (5.3.12).

### Further reading

Fetched on 2026-12-30 (status 200, `examples/5.3/probe-reading.sh`): Node.js
[typescript](https://nodejs.org/api/typescript.html) and
[test runner](https://nodejs.org/api/test.html), the TypeScript
[tsconfig reference](https://www.typescriptlang.org/tsconfig/), and the READMEs of
[reflect-metadata](
https://raw.githubusercontent.com/rbuckton/reflect-metadata/main/README.md)
and [Nest](https://raw.githubusercontent.com/nestjs/nest/master/Readme.md). Shipped in
the installed packages: the typings of `@nestjs/core` and `@nestjs/testing` 12.8.0.
Not fetched (403 here), recalled, verify at docs.nestjs.com: `/first-steps`,
`/providers`, `/fundamentals/custom-providers`, `/modules`,
`/fundamentals/dynamic-modules`, `/fundamentals/injection-scopes`,
`/fundamentals/circular-dependency`, `/fundamentals/lifecycle-events`,
`/fundamentals/testing`, `/cli/overview`.

::: version
Every run used Nest 12.8.0 (`latest`, published 2026-12-29), `reflect-metadata` 0.2.2
and TypeScript 6.0.3; Nest 11.2.16 is the `legacy` tag. Re-verify before upgrading.
:::

### What we did not verify

Fastify; request-scoped providers under load; a `forwardRef` between modules.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.3.15):

@@text examples/5.3/quiz/quiz-output.txt@@

**1.** An interface is erased, so `design:paramtypes` records `Object` (5.3.3).

**2.** An alias is the same instance; `useClass` builds a second (5.3.5).

**3.** No export, so a boot error naming `ClosedApp` (5.3.6).

**4.** Each `register` result is its own module, so two (5.3.7).

**5.** REQUEST bubbles up to the controller: three (5.3.8).

**6.** TRANSIENT builds one for each consumer: two (5.3.8).

**7.** Class definition runs first: `ReferenceError` before Nest (5.3.8).

**8.** `onModuleDestroy` first (5.3.9).

**9.** `init()` runs the init hooks; only `listen()` binds the port (5.3.9).

@@evidence@@
examples/5.3/metadata-output.txt :: ^(Billing|Notifier|Plain)
examples/5.3/tsx-output.txt :: ^Billing
examples/5.3/custom-providers-output.txt :: ^use(Class copy|Existing alias)
examples/5.3/scopes-output.txt :: ^(REQUEST: 3|TRANSIENT)
examples/5.3/lifecycle-output.txt :: ^after (init|close):$ :: 3
examples/5.3/failing-init-output.txt :: ^hooks run
@@end@@

### Exercise solutions

`bash examples/5.3/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 123 run, 111 killed or hung, 12 survived, 90%, 5.3.14):

**1. `tokens`** (5.3.5).

@@code ts examples/5.3/solutions/ex-tokens/tokens.mts@@

@@slice examples/5.3/exercises-output.txt tokens@@

**2. `notify`** (5.3.10).

@@code ts examples/5.3/solutions/ex-notify/notify.mts@@

@@slice examples/5.3/exercises-output.txt notify@@

**3. `clock`** (5.3.7).

@@code ts examples/5.3/solutions/ex-clock/clock.mts@@

@@slice examples/5.3/exercises-output.txt clock@@

**4. `scopes`** (5.3.8).

@@code ts examples/5.3/solutions/ex-scopes/scopes.mts@@

@@slice examples/5.3/exercises-output.txt scopes@@

**5. `hooks`** (5.3.9).

@@code ts examples/5.3/solutions/ex-hooks/hooks.mts@@

@@slice examples/5.3/exercises-output.txt hooks@@

**6. `cycle`** (5.3.8).

@@code ts examples/5.3/solutions/ex-cycle/cycle.mts@@

@@slice examples/5.3/exercises-output.txt cycle@@

### Interview notes

**1. What does a container add over passing parameters?** It reads what each class
needs, builds each part once, in dependency order, and hands it in. The toy built
nothing before `resolve`, then five parts with one shared ledger
(`toy-container-output.txt`, 5.3.2); swapping one part was one registration, `1000
charged 750` (`toy-swap-output.txt`). Follow-up, Nest over Express: modules, scopes,
hooks and overrides, on Express 5.3.0 through the adapter (5.3.4). Trade-off: at Chapter
5.2's size, by hand is better; said, not measured. Failure mode: a missing part or a
loop, named by its path: `no provider for Billing -> Ledger -> Clock`
(`toy-fails-output.txt`).

**2. How does Nest know what to inject?** `tsc` with `emitDecoratorMetadata` stores each
constructor's parameter types under `design:paramtypes`; Nest reads them: `Billing
["Clock"]`, an interface-typed `Notifier` `["Object"]`, an undecorated `Plain` nothing
(`metadata-output.txt`, 5.3.3). The emitted `.mjs` held `__metadata("design:paramtypes",
[GreetingService])`. Follow-up, an interface: erased, so it has no runtime value and
`Object` names nothing; a token supplies the key (5.3.5). Trade-off: types alone are
short; tokens are explicit and a typo fails at boot, naming the argument and the module:
`"CHACHE"` (`token-errors-output.txt`). Failure mode: two libraries registering the
string `"CACHE"`; the second won silently, no error, while symbols stayed apart
(`token-kinds-output.txt`).

**3. Why do `tsx` and type stripping not run Nest?** `node` stops at the first `@`: a
`SyntaxError` (`decorated.mts`). `tsx` ran the file, but `design:paramtypes` was
`undefined`, so `greeting` stayed `undefined` and the answer was 500 with no boot error
(`tsx-output.txt`, 5.3.3). Follow-up, what runs it: `tsc` with `experimentalDecorators`,
`emitDecoratorMetadata` and an explicit `rootDir`, then `node` on the `.mjs`. Trade-off:
a build before every run, against metadata that is correct. Failure mode: silent; an
`@Inject` on every parameter makes `tsx` work. `erasableSyntaxOnly` stays on: `node`
refuses a parameter property too. SWC is named in Chapter 5.10; `nest build` is not run
here.

**4. Name the four custom provider forms.** `useClass`, `useValue`, `useFactory`,
`useExisting` (`custom-providers-output.txt`, 5.3.5; `useValue` a literal, `useFactory`
a function). Follow-up, a factory: when the value needs other providers or async work;
Nest awaited an `async` factory before building its consumers. Trade-off: choose by
need, a class to build, a value to hand over, a recipe or an alias. `useExisting` is an
alias, built 1 and the same instance; `useClass` built 2 (`same: false`). `useValue` was
one object in two apps; `useClass` two. Failure mode: a `useClass` copy meant as an
alias, so state splits; and an optional dependency typo boots with `undefined`.

**5. What is module encapsulation?** A provider is visible only inside its module unless
the module lists it in `exports` and the consumer imports the module (5.3.6). Not
exported, the boot failed naming the asking module, `HiddenApp`, not the holder
(`encapsulation-output.txt`). Follow-up, `@Global()`: exports everywhere with no import,
so `Ticker` booted; the cost is hidden coupling, a reader cannot see where `Clock` comes
from. Trade-off: many small modules give a contract each, at the cost of files. Failure
mode: a global used to silence the error. Re-exporting passed a neighbour's providers on
(`re-exported: boots`); a wrong `exports` stops the boot, not traffic.

**6. `forRoot` against `register`?** By convention `forRoot` configures one module for
the application, `register` makes many configured copies; the names are a convention,
the contract is a `DynamicModule` (5.3.7, recalled, verify at docs.nestjs.com).
`ConfigurableModuleBuilder` generated `forRoot` and `forRootAsync`, whose factory may
await and inject (`configurable-module-output.txt`). Follow-up, why equal options give
two instances: Nest keys a dynamic module by the returned object, so equal options
gave `built 2, same: false`, while one object imported twice built 1
(`dynamic-register-output.txt`). Trade-off: reuse of one module against hidden
duplication of all its providers. Failure mode: importing the class, not the call,
failed on `CONFIGURABLE_MODULE_OPTIONS[id]` (`dynamic-fails-output.txt`).

**7. What are the three scopes?** DEFAULT is one instance for the application, TRANSIENT
one for each consumer, REQUEST one for each request (5.3.8). Boot built `transient 2`
and the two consumers did not share it. Follow-up, bubbling: a REQUEST provider makes
everything that depends on it request-scoped; DEFAULT stayed `shared 1, controller 1`
over three requests; three requests built `perRequest 3, consumer 3, controller 3`, and
boot built none (`scopes-output.txt`). Trade-off: DEFAULT is cheapest but its state must
be safe to share; REQUEST isolates and rebuilds the request-scoped part of the graph
each request. Failure mode: `get()` of a REQUEST provider threw, "marked as a scoped
provider" (`context-id-output.txt`).

**8. What is a circular dependency in Nest?** Two classes that ask each other; with
class-typed parameters the file fails first: `ReferenceError: Cannot access 'Invoices'
before initialization`, at definition, before Nest runs; `forwardRef` on class types did
not help (`cycle-class-output.txt`, 5.3.8). Follow-up, the fixes: extract the shared
part so neither class asks the other; `forwardRef` with an interface type booted, and so
did a third provider that both depend on (`cycle-fixes-output.txt`). Trade-off:
`forwardRef` hides a design knot that a redesign removes, at the cost of one more class.
Failure mode: a token cycle ends in Nest's own error that names `forwardRef()`.

**9. What runs on startup and shutdown?** `init()` ran `onModuleInit`, then
`onApplicationBootstrap`, and the server not listening; `listen()` after `init()` ran no
hook; `close()` ran `onModuleDestroy`, `beforeApplicationShutdown`,
`onApplicationShutdown` (`lifecycle-output.txt`, 5.3.9); `onApplicationBootstrap` ran
after a 20 ms `onModuleInit` finished. A shell reports that end as 143 (4.11.2).
Follow-up, SIGTERM: with `enableShutdownHooks(["SIGTERM"])` the hooks ran and the child
still ended by SIGTERM; without it `store closed` never printed
(`shutdown-signal-output.txt`). Trade-off: work in a hook is awaited and in a
constructor it is not: the hook's connection was open when `init()` resolved
(`constructor-vs-hook-output.txt`). Failure mode: a failing `onModuleInit` rejected
`init()`, yet `close()` ran the destroy hooks (`failing-init-output.txt`).

**10. How do you test a provider with a fake?** `Test.createTestingModule({ imports
}).overrideProvider(TOKEN).useValue(fake).compile()`, then `get()`: no server, the real
factory never ran (`testing-module-output.txt`, 5.3.10). Follow-up: `compile()` builds
the graph and throws on a missing dependency, but an override of a token nobody provides
compiled silently (`testing-missing-output.txt`); `init()` runs the init hooks and
leaves the port closed, `listen(0)` opens it (5.3.9). Trade-off: a fake is fast and
isolates one part; only a full boot proves the wiring. `useMocker` filled a missing
`CLOCK` (`useMocker`), and `overrideProvider` exists only before `compile()`. Failure
mode: a forgotten override left a real folder on disk (`real-store-leak-output.txt`).