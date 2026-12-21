## 4.7.16 Summary, cheat sheet, answer key

@@generated@@

The cheat sheet below holds the numbers of the chapter. Chapter 4.8 turns errors, logs
and these timeouts into policy and configuration.

```text
Socket     bytes, not messages: 1 MiB came as 17 'data' events, the largest 65,536
Server     req is a Readable; res is not instanceof Writable; both share one socket
Port       listen(0): OS picks; EADDRINUSE: port taken; ECONNREFUSED: nobody listens
Body cap   declared length over the cap: 413 and Connection: close; else count chunks
Leaving    for await over req destroys it unless iterator({ destroyOnReturn: false })
write()    false: wait for 'drain'; 1,600 naive writes held 100 MiB, honouring 0.1 MiB
Leaver     req.signal, then res 'close' with writableFinished false; pipeline rejects
Timers     headers 60000, request 300000, keepAlive 5000 (ms); 30000 checks the first two
408        slow headers: handler ran 0 times; slow body: 1; clientError listener: none
Keep-alive 5 requests: 1 connection (global agent), 5 with agent: false
Close      close() keeps a busy connection; sweep closeIdleConnections(); then force
fetch      resolves on a 404 (ok false); read the body once; an unread body holds a socket
fetch err  TimeoutError (no cause) or TypeError "fetch failed" with a cause.code
Codes      ECONNREFUSED, ECONNRESET, UND_ERR_SOCKET, ENOTFOUND, ERR_TLS_*, DEPTH_ZERO_*
DNS        dns.lookup uses the thread pool: position 2 of 5 (4 threads), 1 (8 threads)
Context    kept: handler, data, after await; none: req 'end' and 'close'; bind repairs
Versions   fetch not experimental v21.0.0; req.signal added v26.1.0, changed v26.7.0
Stability  HTTP diagnostics_channel channels: 1 (ran); --use-env-proxy: 1.1 (not run)
```

Further reading. Fetched 2026-12-21 as full JSON pages:
[http](https://nodejs.org/api/http.html), [net](https://nodejs.org/api/net.html),
[dns](https://nodejs.org/api/dns.html), [https](https://nodejs.org/api/https.html),
[tls](https://nodejs.org/api/tls.html), [errors](https://nodejs.org/api/errors.html)
(system errors), [globals](https://nodejs.org/api/globals.html) (`fetch`),
[stream](https://nodejs.org/api/stream.html), [cli](https://nodejs.org/api/cli.html),
[test](https://nodejs.org/api/test.html) and
[diagnostics_channel](https://nodejs.org/api/diagnostics_channel.html). Fetched, one
statement read: [http2](https://nodejs.org/api/http2.html) and
[webstreams](https://nodejs.org/api/webstreams.html). Not fetched:
[MDN](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_fetch), the
[Fetch standard](https://fetch.spec.whatwg.org/) and
[undici](https://undici.nodejs.org/) (both blocked). Runs: Node.js 26.14.0, Linux.

::: version
Docs read: v26.15.1; runs: 26.14.0. The proxy variables (`NODE_USE_ENV_PROXY`, Stability
1.1) were not run.
:::

### What we did not verify

Windows and macOS (the `EADDRINUSE` text, socket buffers); `ETIMEDOUT` on connect;
`dns.resolve` against a real resolver; a proxy of any kind; HTTP/2; WebSocket; the
`keepAliveTimeout` reset race itself; a `requestTimeout` alone with the default check
interval; and undici 8.14.1 (8.12.4 is bundled and was the one that ran). The `fetch`
connection counts are observations, not a cause.

### What carries forward

Chapter 4.8: errors to responses, a structured logger, the request id as policy, the
port and timeouts as configuration. Chapter 4.9: `cluster` and a load run. Chapter
4.10: profiling a slow handler. Chapter 4.11: graceful shutdown (exercise 6 only drains
connections). Chapter 5.1: a router. Part 07: idempotency keys. Part 08: authentication,
TLS policy and smuggling.

### Quiz answers

The quiz program, run twice with identical output (`probe-quiz.sh`), saved in
`examples/4.7/quiz/quiz-output.txt`:

@@text examples/4.7/quiz/quiz-output.txt@@

**1.** `missing: 404 false`: `fetch` resolved with status 404 and `ok` false; it rejects
only when no response arrives (4.7.8). Check `res.ok`.

**2.** One connection for four requests on the keep-alive agent, four with `agent:
false` (4.7.7).

**3.** `413`. The handler compared the declared `Content-Length` (4000) with the cap
(1000) and answered with `Connection: close`; the code never reads `req` (4.7.4).

**4.** `true`, then `false`: the buffer passed its limit, so stop until `'drain'`
(4.7.5). `quiz.mts` ignores that; the honouring run is in interview note 3.

**5.** `TimeoutError`, the name `AbortSignal.timeout` gives (4.7.8).

**6.** A `408 Request Timeout`, a closed socket, no handler call (4.7.6). The run set a
short check interval; with the default 30,000 ms the 408 arrived after more than 10 s.

@@text examples/4.7/timeouts-slow-headers-output.txt@@

@@evidence@@
examples/4.7/timeouts-default-interval-output.txt :: after more than
@@end@@

**7.** 5000. The docs give 65000 on the `createServer` option and 5000 on the property;
the run printed 5000 and `Keep-Alive: timeout=5`. The 65000 line is a value the example
passed in. No side is picked (4.7.6).

@@text examples/4.7/timeouts-defaults-output.txt@@

**8.** `none`; wrapped in `bindContext` it read `A1`. That fits Section 4.6.8: a
listener runs in the context of the code that calls `emit`; the run does not show the
cause (4.7.10).

@@text examples/4.7/context-http-output.txt@@

**9.** Added v26.1.0, changed v26.7.0: "The signal is no longer aborted after the
message completes normally" (docs). On v26.14.0 a normal response left `aborted` false
(4.7.1, 4.7.5).

@@evidence@@
examples/4.7/probe-versions-output.txt :: ^node 
examples/4.7/client-leaves-output.txt :: ^normal:
@@end@@

### Exercise solutions

Run from the repository root; `SOLUTION=1` makes a check load its solution (the six
starters failed: `examples/4.7/exercises-output.txt`). The second command prints the `$
node` lines below (saved in `examples/4.7/solutions/solutions-output.txt`; two runs were
identical, and ten repeats of each check all passed):

```text
$ SOLUTION=1 node examples/4.7/exercises/ex-body/check-body.mjs
$ bash examples/4.7/exercises/run-all.sh solutions
```

**1. `ex-body`.** Decide from the declared length before reading, count while reading,
and keep the request open so the `413` can still be sent (4.7.4). The starter read all
ten chunks before comparing. The check also counts reads with a stand-in request: a
declared length over the cap must give zero reads, and exactly the cap must pass.

@@code ts examples/4.7/solutions/ex-body/body.mts@@

@@slice examples/4.7/solutions/solutions-output.txt body@@

**2. `ex-json`.** Encode first so `Content-Length` is a byte length (30), send head and
body once, and test `headersSent` so a second call returns `false` instead of throwing
(4.7.3). The starter failed exactly those two checks.

@@code ts examples/4.7/solutions/ex-json/json.mts@@

@@slice examples/4.7/solutions/solutions-output.txt json@@

**3. `ex-fetch`.** Two failure shapes become one: a `TimeoutError` by name, a
`TypeError` by `cause.code` (4.7.8, 4.7.9). The body is read to its end (4.7.7), an
`HTTP` error passes through, and a caller's abort is rethrown as it was, so a retry loop
can tell a cancel from a fault. The check counts a second server's connections over two
large 404s: one means the body was read.

@@code ts examples/4.7/solutions/ex-fetch/fetch-json.mts@@

@@slice examples/4.7/solutions/solutions-output.txt fetch@@

**4. `ex-export`.** `pipeline` honours backpressure and destroys the source when the
response closes or the signal aborts; `ERR_STREAM_PREMATURE_CLOSE` and `AbortError` mean
the client left, not a fault (4.7.5, 4.7.6).

@@code ts examples/4.7/solutions/ex-export/export.mts@@

@@slice examples/4.7/solutions/solutions-output.txt export@@

**5. `ex-limit`.** The place passes to the next waiting call in `finally`, so a failed
task gives it back; a queued call removes itself when its signal aborts, and an already
aborted signal rejects before queueing (4.7.7, 4.7.8).

@@code ts examples/4.7/solutions/ex-limit/limit.mts@@

@@slice examples/4.7/solutions/solutions-output.txt limit@@

**6. `ex-drain`.** Stop accepting, close idle connections, then race the server's
`close` event against the deadline and cut what is left only if the deadline won
(4.7.7). The solution sweeps `closeIdleConnections()` each 50 ms, because a connection
whose response ends after `close()` becomes idle only then.

@@code ts examples/4.7/solutions/ex-drain/drain.mts@@

@@slice examples/4.7/solutions/solutions-output.txt drain@@

The finding behind the sweep: one `closeIdleConnections()` call right after `close()`
skips a busy connection, and nothing closes it when its response ends.
`drain-finding.mts` saves it with a 100 ms response; its `head` mode shows the cause:

@@code ts examples/4.7/drain-finding.mts@@

@@text examples/4.7/drain-finding-output.txt@@

@@text examples/4.7/drain-finding-head-output.txt@@

The connection was still open 300 ms after its response ended and closed at the second
sweep. The response said `Connection: keep-alive`, so the connection went idle only then
and lived on for the keep-alive time the docs combine with a buffer:

@@evidence@@
examples/4.7/probe-docs-output.txt :: combined with the server :: 2
@@end@@

So `close()` and a sweep see only the connections idle at that moment (Section 4.7.7).

### Interview notes

**1. Accept to handler.** The kernel accepts a TCP connection and `net` emits
`'connection'` with a socket; `http` parses the bytes into a request line and headers
and only then calls the listener with `req` and `res` over that one socket (4.7.2,
4.7.3). A socket delivers bytes, not messages: 1 MiB arrived in 17 `data` events.
The `'connection'` event read `none` for the id: no request exists yet.

@@evidence@@
examples/4.7/chunks-output.txt :: ^big - .data. events
examples/4.7/messages-output.txt :: ^one socket
examples/4.7/context-http-output.txt :: connection
@@end@@

**2. Capping a body.** Two checks, because a chunked upload declares no length: a
declared length over the cap gets `413` and `Connection: close` before one byte is read;
otherwise count chunks while reading. The count overshoots by what one read delivers
(cap 1,024: 4,000 caught at 4,000, ten 500-byte chunks at 5,000). Leaving the loop
destroys the request unless `destroyOnReturn: false`. A naive upload left
982,839 bytes on disk after its `413` (4.7.4). `431` was not run.

@@evidence@@
examples/4.7/body-caps-output.txt :: cap hit|destroyed|declared
examples/4.7/upload-cap-output.txt :: ^/(naive|clean) 5000000
@@end@@

**3. Backpressure and a client that left.** `write()` returns `false` when the buffer
passes `highWaterMark` (65,536 here); stop until `'drain'` (4.4.4). The mark is a
threshold, not a cap: `write()` still accepts data, so a loop that ignores `false` grows
the buffer without limit. Ignoring it queued 1,600 writes and 100 MiB; honouring it
stopped at 60 writes and 0.1 MiB. When the client leaves, `req.signal` aborts, `res`
closes with `writableFinished` false and `pipeline` rejects (4.7.5).

@@evidence@@
examples/4.7/backpressure-naive-output.txt :: ^naive (writes|peak)
examples/4.7/backpressure-honour-output.txt :: ^honour (writes|peak)
examples/4.7/client-leaves-output.txt :: res close|pipeline|generator
@@end@@

**4. The server timeouts.** `headersTimeout` (60000) bounds the request head,
`requestTimeout` (300000) the whole request, `keepAliveTimeout` (5000) an idle
connection. `headersTimeout` and `requestTimeout` are checked each
`connectionsCheckingInterval` (30000 ms); an idle connection is closed by
`keepAliveTimeout` alone. Slow headers got `408` and the handler ran 0 times; a slow
body got `408` after the handler began (1 call). A `clientError` listener that only logs
sent no `408` and left the socket open (4.7.6).

@@evidence@@
examples/4.7/timeouts-slow-headers-output.txt :: handler calls
examples/4.7/timeouts-slow-body-output.txt :: handler calls
examples/4.7/client-error-listener-output.txt :: ^listener (after|reply)
examples/4.7/timeouts-idle-keep-alive-output.txt :: idle for less
@@end@@

**5. `ECONNRESET` on a reused connection.** A client that reuses an idle connection just
as the server closes it gets a reset; keep the client's idle time below the server's
`keepAliveTimeout` and retry only a safe request (4.7.7). The docs say
`keepAliveTimeoutBuffer` (1000 by default) makes the server close slightly after the
`Keep-Alive` time it advertised. The run printed 5000 (the docs also say 65000); five
requests shared one connection. The race itself was not run.

@@evidence@@
examples/4.7/timeouts-defaults-output.txt :: ^keepAliveTimeout
examples/4.7/keepalive-output.txt :: ^(global agent|agent: false)
@@end@@

**6. What `fetch` resolves on.** Any response, a 404 included; it rejects when none
arrives. Read the body once (a second read threw `TypeError`), and read or cancel it so
the connection returns to the pool (4.7.8, 4.7.7). Ten parallel requests opened 10
connections, sequential ones 2, three unread large bodies 3: observations of undici
8.12.4, no cause given.

@@evidence@@
examples/4.7/fetch-basics-output.txt :: ^(404|read twice)
examples/4.7/fetch-connections-output.txt :: ^(sequential|parallel|unread)
@@end@@

**7. A deadline, and when to retry.** `AbortSignal.timeout` rejects with a
`TimeoutError`, a caller's abort with its own reason; a refusal or reset is a
`TypeError` with a `cause` (4.7.8, 4.7.9). Retry network faults and 500 and up, not a
400, with the deadline per try. A timed-out request may have been processed. The lab's
tests failed, or were cancelled, when the deadline or `AbortSignal.any` was removed
(4.7.12).

@@evidence@@
examples/4.7/fetch-basics-output.txt :: ^(timeout|abort)
examples/4.7/lab-b-tests-output.txt :: deadline|caller|400|503
@@end@@

@@text examples/4.7/lab-b-mutants-output.txt@@

**8. `dns.lookup` or `dns.resolve`.** The docs say `lookup` calls `getaddrinfo` on the
libuv thread pool, so it queues behind busy threads: with four threads it finished
second of five in three trials, with `UV_THREADPOOL_SIZE=8` first (4.7.9, 4.2.3). The
docs say `resolve` asks a DNS server (not run). If the pool is the bottleneck, raise
`UV_THREADPOOL_SIZE` or use `resolve`; then a name known only from `/etc/hosts` may not
resolve (an inference from the docs).

@@evidence@@
examples/4.7/dns-pool-output.txt :: ^trial 1
examples/4.7/dns-pool8-output.txt :: ^trial 1
@@end@@

**9. Losing the request id.** The context followed `await` and the `data`, `finish` and
response `close` listeners (full run: answer 8) but not `end` and request `close`, which
read `none`; `bindContext` repaired `end` (4.7.10). That fits Section 4.6.8; the cause
was not run. Print `getContext()` in the listener: `none` means the context was lost
there. Use `run`, not `enterWith`.

@@evidence@@
examples/4.7/context-http-output.txt :: ^(end|req close) .*
@@end@@

**10. A retry for a `POST` to a payment service.** Retry only what is safe to repeat.
The lab's `POST` is idempotent because the store keeps the last order per ref (3.6.12);
a payment is not, so send an idempotency key (3.7.9; none was run). The lab client
retried a network fault or 500 and up, never a 400; a `TimeoutError` may mean the
payment went through (4.7.12). Cap the tries (the lab makes 3) and wait between them:
retries add load to a struggling service.

@@evidence@@
examples/4.7/lab-b-demo-output.txt :: ^stub
examples/4.7/lab-b-tests-output.txt :: 503|400
@@end@@
