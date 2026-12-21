## 4.7.15 Interview questions and self-check quiz

@@generated@@

Answers: Section 4.7.16.

### Interview questions

::: interview
**1. Accept to handler (4.7.2, 4.7.3)?** Follow-up: what did `'connection'` see of
the request id?

**2. Capping a body, and why two checks (4.7.4)?** Follow-up: what did the counted
check do?

**3. Response backpressure, and a client that left (4.7.5)?** Follow-up: what did
`res close` print for `writableFinished`?

**4. The server timeouts and what each guards (4.7.6)?** Follow-up: how often ran the
handler for slow headers?

**5. `ECONNRESET` on a reused connection (4.7.7)?** Follow-up: which `keepAliveTimeout`
did the run print?

**6. What `fetch` resolves on, and the response (4.7.8)?** Follow-up: how many
connections did ten parallel requests open?

**7. A `fetch` deadline and when to retry (4.7.8, 4.7.12)?** Follow-up: which error name
did `AbortSignal.timeout` give?

**8. `dns.lookup` or `dns.resolve`, and the pool (4.7.9)?** Follow-up: at which position
of five did `dns.lookup` finish?

**9. Losing the request id, and the repair (4.7.10)?** Follow-up: what did the `end`
listener read?

**10. A retry for a `POST` to a payment service (4.7.12)?** Follow-up: from which status
up did the lab client retry?
:::

### Self-check quiz

Items 1 to 5 use this file:

```ts
@@QUIZ@@
```

Predict its output first; the run is in Section 4.7.16.

1. What do status and `ok` of `/missing` print; does it reject (4.7.8)?
2. How many connections does each loop of four requests open (4.7.7)?
3. What status gets the 4000-byte `POST`; was its body read (4.7.4)?
4. What do the two `write()` calls return; what follows `false` (4.7.5)?
5. Which error name does the `/hang` fetch print (4.7.8)?
6. What gets a client with slow headers (4.7.6)?
7. The docs say 65000 and 5000 for `keepAliveTimeout`: which printed (4.7.6)?
8. Which id does a `req.on("end")` listener read (4.7.10)?
9. Which versions do the docs name for `req.signal` (4.7.1)?
