@@generated@@
## 5.7.16 Summary, cheat sheet, further reading, answer key

The port is the feature's own interface, and each adapter implements it: a fake, a
file, SQL (5.7.2 to 5.7.6). A token picks the adapter, and tenant isolation lives
inside it (5.7.3, 5.7.5). A mapper turns rows into domain objects (5.7.7). A unit of
work keeps its writes until the commit, so a failure stores nothing (5.7.8). A driver
error is mapped to a fixed answer (5.7.9). ORMs were compared, not run (5.7.10).

```text
Port       one interface the feature owns; async, so a fake and SQL fit it
Token      DataModule.register picks the adapter; a missing token fails the boot
Contract   9 cases x 3 adapters = 27; a loop over nothing passes, so count the checks
Positions  increase only: sqlite gave 1 2 4; a page exactly full says more: false
Tenant     read in the adapter, bound never joined; t-a against t-ab; no tenant fails
Rows       null prototype; unit_price a string; spread, then map; lines sorted
Unit       writes kept to the commit; afterCommit after it; a late write is refused
Held       BEGIN across an await lost B's write; one synchronous unit kept it
Errors     errcode 2067, 275, 1299 are INVALID_INPUT 400; 1 and 5 SAVE_FAILED 500
Fake       restart: memory 404, file and sqlite 200; the contract still passed
ORMs       named, not run; drizzle-orm 0.45.4 has no node-sqlite export
Labs       test:nest A 166, B 189; mutants A 7 of 156 and B 16 of 146 survived
Exercises  six starters fail, six solutions pass; 26 of 189 mutants survived
```

### Checklist

- Put the tenant in the adapter, bound; run one contract suite over every adapter.
- Keep a unit synchronous; send events in `afterCommit`; map driver errors.

### Obligations paid

The `TenantOrders` store becomes a port with three adapters (5.7.2 to 5.7.6, 5.7.11),
and the batch route is one unit (5.7.8, 5.7.12). The prefix of 5.6.11 is now a partition
inside the file adapter (5.7.4), and the shared-cache leak is run (5.7.6); a log line or
a queue message is left to Chapters 5.8 and 6.8.

### Further reading

Tried on 2026-12-31 (`examples/5.7/probe-reading.sh`, saved twice, identical): the
[Node SQLite page](https://nodejs.org/api/sqlite.html) and its source
`doc/api/sqlite.md` answered 200; the Node page was read in 5.7.1 (stability 1.2).
`docs.nestjs.com`, `sqlite.org` and `martinfowler.com` answered 000 (blocked here);
recalled, verify at docs.nestjs.com `/techniques/database` and
`/fundamentals/custom-providers`, sqlite.org `/rescode.html`, and Fowler's Repository
and Unit of Work pages.

::: version
Every run used Node 26.14.0, Nest 12.8.0, SQLite 3.54.1, TypeScript 6.0.3 and Zod 4.6.7.
:::

### What we did not verify

An ORM run; a second connection or a lock; WAL; a pool; Postgres; real authentication
(Part 08); migrations.

### Quiz answers

The quiz output, saved twice, identical (`quiz.mts`, 5.7.15):

@@text examples/5.7/quiz-output.txt@@

**1.** `null`: `undefined` is bound as NULL (5.7.7).

**2.** `AssertionError`: the row has a null prototype (5.7.7).

**3.** `0`: each `:memory:` handle is its own database (5.7.5).

**4.** `false`: an exactly full page has no more (5.7.2).

**5.** `EUR`: the cache key lacked the tenant, so `t-b` read t-a's order (5.7.6).

**6.** `1 2 4`: the update used up number 3 (5.7.5).

**7.** `19`: `2067 & 0xff`, the constraint code (5.7.9).

**8.** `UnitEndedError`: the unit had answered (5.7.8).

**9.** `0 stored, 0 logged`: the failed batch kept nothing (5.7.8).

### Exercise solutions

`bash examples/5.7/exercises/run-all.sh` printed these lines for the solutions (saved
twice, identical; mutants: 189 run, 163 killed, 26 survived, 5.7.14):

**1. `delete`** (5.7.2, 5.7.6).

@@code ts examples/5.7/solutions/ex-delete/delete.mts@@

@@slice examples/5.7/exercises-output.txt delete@@

**2. `latency`** (5.7.6).

@@code ts examples/5.7/solutions/ex-latency/latency.mts@@

@@slice examples/5.7/exercises-output.txt latency@@

**3. `currency`** (5.7.7, 5.7.9).

@@code ts examples/5.7/solutions/ex-currency/currency.mts@@

@@slice examples/5.7/exercises-output.txt currency@@

**4. `tenant-test`** (5.7.5).

@@code ts examples/5.7/solutions/ex-tenant-test/tenant-test.mts@@

@@slice examples/5.7/exercises-output.txt tenant-test@@

**5. `after-commit`** (5.7.8).

@@code ts examples/5.7/solutions/ex-after-commit/receive.mts@@

@@slice examples/5.7/exercises-output.txt after-commit@@

**6. `break`** (5.7.8).

@@code ts examples/5.7/solutions/ex-break/break.mts@@

@@slice examples/5.7/exercises-output.txt break@@

### Interview notes

**1. Repository, DAO or active record?** A DAO is one object per table whose methods
mirror its queries; a repository speaks the domain's words and may sit over several
tables, as `put(order)` does over `orders` and `order_lines`. The port belongs to the
feature, so the same code ran over a fake and over rows and printed the same lines,
`PO-2: 19.00 EUR` and `PO-9: not found` (5.7.2). Follow-up, who owns it: the feature, so
the store can change without it noticing. The mapper is the data-mapper part (5.7.7).
Trade-off: an ORM's repository is owned by the ORM, and the feature then speaks its
types. Failure mode: a synchronous interface returned a `Promise`, and `tsc` said
`TS2739` (`clinic-output.txt`, 5.7.13).

**2. Port and adapter?** In one sentence: one interface, many implementations. One port,
three adapters; `DataModule.register` answered the same 105 bytes from memory, file and
sqlite (5.7.3). Follow-up, what the token hides: the class. A missing `ORDER_STORE`
stopped the boot and the message named it. Trade-off: a factory function is less
ceremony than an `@Injectable()` class, and the module chooses the adapter once. Failure
mode: an adapter that asked for `ORDER_REPOSITORY` got `TypeError: Cannot convert a
Symbol value to a string`; the sqlite handle was open before close and closed after, so
the module closes it with the app, once.

**3. Why a contract suite?** It runs one list of cases over every adapter: nine cases
over three adapters were 27 passes (5.7.6), so a new adapter is judged by the same
questions as the others, with no new test to write. Follow-up, a loop over nothing: a
weak check passed on an adapter that lists nothing, `0 checked`, and the strong check
returned `false`. Trade-off: per-adapter tests say more about one adapter, and cost a
copy each. Failure mode: the SQL adapter's positions were `1 2 4`, still increasing,
which is all the port asks (5.7.2); a gap in the cases is a gap in the proof.

**4. Unit of work or database transaction?** A unit holds its writes in memory and
stores them at the end: inside it `stored: 0` while `read own write: PO-1` (5.7.8).
Follow-up, when is a write stored: at the commit. The invalid third order left 0 stored
and 0 logged; three valid orders stored 3 and logged once, after the commit. Trade-off:
it is simpler than a held `BEGIN`, but the writes wait in memory. Failure mode: a write
after the unit ended threw `UnitEndedError` and the stored count stayed 3, so a caller
learns that its write was lost, and the log stays empty for a failed unit.

**5. What does a transaction manager through ALS give, and where does it break?** The
repository finds the current unit with no argument, since `CurrentUnit` keeps it in
`AsyncLocalStorage` (5.7.8, 4.6.7). Follow-up, a late write: `UnitEndedError`; the
exercise `ex-break` dropped that check and exactly one test failed, the late write
(5.7.14). Trade-off: hidden state, easy to forget, against a unit passed through every
call. Failure mode: a handler that outlives its 503 cannot store its late write, which
the Lab B test names in full, so the late write is refused and not lost silently, which
is the reason for the check.

**6. ORM or hand mapper?** The hand mapper took a row whose `unit_price` was the string
`9.50` and whose null prototype failed `deepStrictEqual`; the spread row passed and
`toOrder` equalled the original (5.7.7). Follow-up, the null prototype: spread the row,
then map it. Trade-off: an ORM saves the mapping and brings its own entities; the
registry showed `typeorm` 1.1.4, `mongoose` 9.14.2 and `drizzle-orm` 0.45.4, which I
compared and did not run (5.7.10). Failure mode: lines arriving `C-3 A-1 B-2`, so the
mapper sorts them and a missing line, as in the run, `no line 2`, raises a `MapperError`
instead of a short order.

**7. How is a constraint error mapped?** By the driver's `errcode`: 2067, 275 and 1299
became `INVALID_INPUT` 400, and 1 and 5 became `SAVE_FAILED` 500 (5.7.9). Follow-up, the
message: the unmapped route sent `CHECK constraint failed: length(ref) BETWEEN 1 AND 64`
to the client; the mapped one sent a fixed sentence and logged the cause. Trade-off: the
mapper knows one engine's codes, so a second engine needs its own table. Failure mode: a
closed database answered 500 `SAVE_FAILED`, which is not a rule the caller broke, so it
must not be a 400, and the cause goes to the log, not the client.

**8. Tenant isolation in the adapter or in a wrapper?** In the adapter: `t-a` listed
`PO-1@1 PO-2@2`, `t-ab` listed only its own `PO-9@1`, and a call with no tenant failed
closed (5.7.4). Follow-up, a prefix: `t-a:` with its separator, as 5.6.9 showed, so that
`t-a` never matches `t-ab`. Trade-off: a wrapper is one place, but it cannot reach
inside a query, and an adapter can be wrong in one query. Failure mode: a tenant joined
into the SQL returned 3 rows where the bound value returned 0 (5.7.5), and a cache keyed
by `ref` served `EUR`, t-a's order, to `t-b` (quiz 5); the tenant belongs where the
query is made.

**9. Fake or mock?** A fake keeps state and passes the contract; a mock only records calls
(5.7.6). Follow-up, what the contract proves: only its cases; `ex-latency` wrapped a fake
and 13 checks passed, nine of them the lab's contract suite. Trade-off: a fake is code to
maintain and must itself pass the suite, or it only agrees with itself. Failure mode:
after a restart the memory adapter answered 404 where file and sqlite answered 200
(`lab-a-demo-output.txt`, 5.7.11), so a fake hides durability, which only the file and SQL
adapters show.

**10. What does a transaction held across awaits do?** It let B's write join A's open
transaction: B read `["a1","b1"]`, and after A rolled back the rows were `[]` (5.7.8,
5.7.13). Follow-up, the fix: one synchronous unit each, and B's write stayed, `["b1"]`.
Trade-off: the writes wait in memory until the commit, and the unit is one step. Failure
mode, the header: a header set before a failed commit said `/orders/PO-1` on a 500; set
in `afterCommit` it stayed `null` (`clinic-output.txt`), so send what a client reads,
and any event, after the commit, never before it.

@@evidence@@
examples/5.7/port-feature-output.txt :: ^memory PO-2
examples/5.7/data-module-run-output.txt :: ^same body
examples/5.7/contract-traps-output.txt :: ^(sqlite|weak|strong)
examples/5.7/unit-of-work-run-output.txt :: ^  (stored|late write)
examples/5.7/interleave-run-output.txt :: ^held BEGIN: rows
examples/5.7/row-mapper-output.txt :: ^(unit_price|rows arrive)
examples/5.7/driver-errors-run-output.txt :: ^(duplicate|no such) 
examples/5.7/file-adapter-output.txt :: ^t-a(b)? list
examples/5.7/lab-a-demo-output.txt :: after a restart
@@end@@
