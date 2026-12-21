# Chapter 4.7 — HTTP, Networking & the Fetch API

Status: approved (automatic, 2026-12-21)

Part: 04. Prerequisites: 4.1 (the loop, poll phase names sockets 4.1.5; `dns.lookup` queued
behind the pool 4.1.4), 4.2 (the pool 4.2.3, `dns.lookup` timed once in 4.2.3, "attach the
`once` before the call" 4.2.12), 4.3 (`Buffer`: a socket delivers `Buffer`s), 4.4 (`pipeline`,
`'drain'`, `highWaterMark`, `ServerResponse` is not `instanceof Writable` 4.4.9, the
`frameDecoder` "feeds Buffers", "HTTP chunking uses other rules (Chapter 4.7)", "a request-scoped
signal bounds work per client", "a failed stage must release the client's socket"), 4.5
(`createReadStream`, `splitLines`, the store `openOrderStore` 4.5.12 that `PUT`s go through,
`parseArgs` 4.5.10), 4.6 (`withContext`, `getContext`, `bindContext`, the rule "a listener
runs in the context of the code that calls `emit`", the deferral "4.7 runs `AsyncLocalStorage`
with `http.createServer`", `ServerEvents` and `withEvents`, `events.once` rejecting on
`'error'`, the built-in `diagnostics_channel` channels named in 4.6.9), 1.7.5
(`AbortSignal.timeout`, `any`: **owned there**), 1.7.6 (retry: reused, not rewritten), 1.7.2
(`AppError`), 3.7 (Route Handler as the framework's version: comparison in one sentence),
3.7.9 (`Idempotency-Key`: named), 3.4.6 (Next.js's `fetch` cache options are a **different
layer**: one sentence). Forward only (one plain sentence each, "Chapter", not "Section"):
4.8 (the error-to-response mapping, the structured logger, the correlation id as a policy,
configuration for the port and timeouts), 4.9 (many server processes: `cluster` shares a
listening socket), 4.10 (a slow handler found with a profile; leaked sockets in a heap
snapshot), 4.11 (graceful shutdown: draining and `closeAllConnections` order; the health
route), 5.1 (a real router and middleware replace the path switch), Part 07 (API design:
idempotency, pagination, real-time), Part 08 (TLS, CORS, request smuggling, authentication).

## Scope

How a Node.js process talks over a network, and what each layer does with the bytes. One
idea carries the chapter: **a connection is a byte stream with a life of its own; every
HTTP object in Node.js is a stream or a timer sitting on one, so every limit, every
failure and every context rule is a stream rule or a timer rule from 4.4 and 4.6**. Layers
are added when the previous one cannot answer the next question. **Sockets** first (`node:net`:
a TCP server and client, `listen`, port 0, `EADDRINUSE`, `ECONNREFUSED`, and the fact that a
socket delivers bytes, not messages); then **the server** (`node:http`: `createServer`,
`IncomingMessage` and `ServerResponse` as streams, status, headers, `Content-Length` against
chunked); **bodies in** (a size cap checked on the declared length and on the bytes, `413`,
JSON parsing, and why a cap on the *count* of bytes is not a cap on the *time*); **bodies out
and the client that leaves** (backpressure over a socket, `write()` returning `false`, a
client that never reads, `req.signal`, `pipeline` ending with `ERR_STREAM_PREMATURE_CLOSE`);
**server timeouts** (`headersTimeout`, `requestTimeout`, `keepAliveTimeout`,
`connectionsCheckingInterval`, the `408`, and the `clientError` listener that hangs a
request); **keep-alive and agents** (connection reuse counted, `http.Agent`, `maxSockets`,
`server.close()` against `closeIdleConnections` and `closeAllConnections`); **`fetch`**
(undici, `Request`/`Response`/`Headers`, a body that must be read or cancelled, redirects,
`AbortSignal.timeout` and `any`, the two error shapes); **names, certificates and
connection errors** (`dns.lookup` on the pool against `dns.resolve`, a TLS handshake with a
self-signed certificate and the four `code`s a client sees, a table of error codes with
which are worth a retry); and the **request context across a real server** (4.6's
deferral, run: where `AsyncLocalStorage` survives and the one listener that loses it). It
ends in two labs that extend `acme-orders/server/`: the HTTP server (routes, body cap,
timeouts, context), then a client with a deadline, retry and the request id.

Out of scope, named in one sentence at most: routing, middleware, validation and a
framework (Part 05; the lab's path switch is the minimum), authentication, CORS, rate
limits and request smuggling (Part 08), HTTP/2 and `node:http2` (named; **not run**; docs
`http2.json` read for the statement only), WebSocket (the global `WebSocket` client is named
and `typeof` printed; **not run**; Part 07), `EventSource` (named, `typeof` printed),
`dgram` (UDP), `node:tls` options beyond a certificate, a `ca` and the printed handshake
facts (Part 08), proxies (`NODE_USE_ENV_PROXY`, `http.setGlobalProxyFromEnv`,
`HTTP_PROXY`: docs text read, **not run**; Stability 1.1, added v24.5.0), undici's own
API and options other than the `dispatcher` fetch option (`process.versions.undici` printed;
`npm view undici version` 8.14.1 recorded in the Part plan; **not installed**), HTTP caching
and conditional requests, multipart and `FormData` bodies, cookies, content negotiation
and compression of responses (named; 4.4 owns gzip as a `Transform`), `Expect:
100-continue`, `Upgrade`, `CONNECT`, HTTP pipelining, `maxHeaderSize` and `431` (default
16,384 printed; behaviour **not run**), `insecureHTTPParser`, `httpValidation` (named from
the `createServer` option list, **not run**), `server.maxConnections`, `ETIMEDOUT` on
connect (no blackhole address in the sandbox: docs text only), Windows, macOS, Node.js
versions other than 26.14.0 (the docs pages read are v26.15.1; behaviour on 26.15.1 **not
run**).

## Environment note (read first)

The sandbox sets `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192`, runs as **root**
and routes outbound HTTPS through an egress proxy (`HTTPS_PROXY` is set); **every
example talks to `127.0.0.1` on port 0** and none reaches the internet (a `fetch` to
`http://127.0.0.1:PORT` and an `https://localhost:PORT` request reached the local servers
with the proxy variables set: observed); proxy support through `NODE_USE_ENV_PROXY` is docs
text, **not run**. Memory probes
run as `env -u NODE_OPTIONS node ...` (4.2 to 4.6 convention; the first output line prints
`NODE_OPTIONS ""`); every probe runs under `timeout`. **Ports 3661 to 3664 are reserved**
(4.1 used 3601 to 3610, 4.2 3611 to 3614, 4.3 3621 to 3624, 4.4 3631 to 3634, 4.5 3641 to
3644, 4.6 3651 to 3654 unused); **only 3661 is opened**, by the lab's `serve.mts` demo in
4.7.12, free-checked with `curl` first; every other server uses port 0 and prints no port
(it varies: print `PORT`). A server a script starts in the background is started without
`setsid` (a `setsid` wrapper forks and `$!` is then the wrapper: the plan author's first
demo left the real process running until killed by pid), its pid is captured with `$!`,
and it is killed by pid in the same script; never `pkill`, never a bare `wait`. The TLS
example needs a certificate: `openssl req -x509 ...` (OpenSSL 3.0.13 in the sandbox) writes
a two-day self-signed certificate for `localhost` and `127.0.0.1` into a `mkdtemp` folder
removed in `finally`/`trap`; the key is never committed (the saved output prints no key
material). Test baseline of `acme-orders`: **381** (`npm test` 15.6 s on the scratch copy;
381 pass, 0 fail); `node --test server/test/` **75** (4.6 review).

## Verified facts already in hand

Every item was run on 2026-12-21 with Node.js 26.14.0 (`source /opt/nvm/nvm.sh && nvm use
26`; `node -v` printed `v26.14.0`), Linux x86_64, 4 CPUs, root, undici `process.versions.undici`
**8.12.4**, in `.../scratchpad/p47` (probes `net1.mts`, `chunks1.mts`, `msg.mts`, `body1.mts`,
`body2.mts`, `upload1.mts`, `bp1.mts`, `abort1.mts`, `sig1.mts`, `to1.mts`, `to2.mts`,
`ka1.mts`, `fetch1.mts`, `fetch2.mts`, `fetch3.mts`, `close1.mts`, `err1.mts`, `dns1.mts`,
`tls1.mts`, `als1.mts`, `dc1.mts`) and `.../scratchpad/ao47` (a copy of `acme-orders` made as
in 4.3 to 4.6: `tar` without `node_modules` or `dist`, `cp -al` of the **two**
`node_modules` folders; without the `web-next` one `npm test` fails 5 tests: a scratch-copy
artefact). Probes that print numbers ran at least twice (counts three times); numbers said
to vary are samples. None of this is book text: every section writer re-runs the item into
a saved file and replaces any number that differs. **Plan numbers are leads, not results.**

1. **Sockets** (4.7.2; `net1.mts`, `chunks1.mts`). `net.createServer().listen(0,
   "127.0.0.1")` then `server.address()` is an object `{ address, family: 'IPv4', port }`
   with a port above 0 (docs: `address()` is `null` before `'listening'` and after
   `close()`). A client socket is `instanceof Duplex`; a `for await` over it read the
   echoed `hello`. A second `listen` on the same port emitted `'error'` with `code`
   **`EADDRINUSE`**, `syscall` `listen` and message `listen EADDRINUSE: address already in
   use 127.0.0.1:PORT`; **`once(server, "error")` caught it** (the 4.6.5 rule: the first
   `'error'` rejects `once`). `net.connect` to a closed port: `ECONNREFUSED`, `syscall`
   `connect`, `address` `127.0.0.1`, `port` the closed one. **A handwritten HTTP request on
   a socket** (`GET /orders?tenant=t1 HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`)
   got `HTTP/1.1 200 OK\r\nDate: ...\r\nConnection: close\r\nContent-Length: 24\r\n\r\nhi GET
   /orders?tenant=t1`: **HTTP is text on a byte stream** (print the `Date` as `<date>`).
   **A socket delivers bytes, not messages**: two small writes arrived as **1** `'data'`
   event of 4 bytes; one 1 MiB write arrived as **17** events, the largest **65,536** bytes
   (3 runs identical; a loopback sample; the count varies by kernel: print one run and say
   so). Docs (`net.json`): a `net.Server` is an `EventEmitter`; `server.close()` stops
   new connections and keeps existing ones until they end, then emits `'close'`; a
   `net.Socket` is a `stream.Duplex`; `allowHalfOpen` default `false` (named). Docs
   (`errors.json`, system errors): the one-line texts of `EADDRINUSE`, `ECONNREFUSED`,
   `ECONNRESET`, `EPIPE`, `ETIMEDOUT`, `ENOTFOUND` ("not a standard POSIX error").
2. **The server and its messages** (4.7.3; `msg.mts`). In a request listener: `req`
   `instanceof Readable` **true**; `res` `instanceof Writable` **false** (the 4.4.9 fact
   again) and `instanceof http.OutgoingMessage` **true**; `req.socket === res.socket` true
   and `instanceof Duplex`. `req.method` `GET`, `req.url` `/orders?tenant=t1` (a string:
   path plus query, **not** a URL: parse with `new URL(req.url, "http://localhost")`;
   `pathname` `/orders`, `searchParams.get("tenant")` `t1`), `httpVersion` `1.1`. **Header
   names are lowercased and duplicates are joined**: raw `X-Tenant: a` and `x-tenant: b`
   gave `headers["x-tenant"]` `"a, b"` and `rawHeaders` kept both spellings. `res.statusCode`
   defaults to **200**, `headersSent` **false** until the first `write` or `end`. `res.end(
   body)` with no earlier write set **`Content-Length`** (11 for `{"ok":true}`) and
   `statusCode = 201` gave `201 Created`; **two `write`s then `end`** gave **`Transfer-
   Encoding: chunked`** with the wire text `3\r\nabc\r\n0\r\n\r\n` for `a`, `b`, `c`
   written separately (the three writes went out as **one** 3-byte chunk in the run:
   observed, **print what the run printed** and do not promise one chunk per write); **`setHeader` after the first `write`** threw
   `ERR_HTTP_HEADERS_SENT`. `fetch` of the same server showed the client's default
   headers (`connection: keep-alive`, `accept: */*`, `accept-language: *`,
   `sec-fetch-mode: cors`, `user-agent: node`, `accept-encoding: gzip, deflate`; the
   writer prints the names only). Docs (`http.json`, read in the converted text): "the
   interface is careful to never buffer entire requests or responses"; "very low-level ...
   does not parse the actual headers or the body"; `IncomingMessage` extends
   `stream.Readable`; `message.headers` keys lowercased; `'request'` "may be multiple
   requests per connection".
3. **Bodies in** (4.7.4; `body1.mts`, `body2.mts`, `upload1.mts`). Cap 1,024 bytes. A
   **declared** `Content-Length: 4000` answered `413` **before any byte was read** (the
   handler returned from the header). With the body **ignored** (`res.end` and never read) a
   4,000-byte and an 8,000,000-byte POST both still received the `413` text (the response
   is not blocked by the unread body). A `for await (const chunk of req)` loop counting
   bytes: 4,000 bytes in one chunk gave `cap hit at 4000` (**the cap is checked after
   the chunk arrived: the overshoot is up to one chunk**); 500 bytes answered `200 ok 500`;
   a **chunked** upload (a `ReadableStream` body, `duplex: "half"`, no `Content-Length`,
   `Transfer-Encoding: chunked`, ten 500-byte chunks) tripped the cap with the counted
   size at **5,000**: the whole body had arrived in one read (observed; the overshoot is
   whatever one read delivers; **the writer re-runs and prints the real number**). **Leaving the `for await` loop by a throw destroys the request**: afterwards
   `req.destroyed` **true** and `req.socket` **`null`**, yet `res.end` still delivered the
   `413` (`res` keeps its own socket); with `req.iterator({ destroyOnReturn: false })`
   the request stayed open (`destroyed` false, `socket` set) and the `413` was delivered
   too. Both runs set `Connection: close` on the `413` (the unread rest of the body must
   not become the next request: say why in one sentence; **request smuggling is Part
   08**). A fetch of a `ReadableStream` body **without `duplex: "half"`** threw
   `TypeError RequestInit: duplex option is required when sending a body.` (`fetch3.mts`).
   `upload1.mts` (cap 1,000,000 with a counting `Transform`: `pipeline(req, cap,
   createWriteStream(file))`): a 500,000-byte upload answered `200 saved` and left 500,000
   bytes; a 5,000,000-byte upload answered `413 BODY_TOO_LARGE` and **left a partial file of
   982,844 bytes on disk** (a sample: print what the run printed; the point is that a
   capped stream upload must delete or never rename the partial file: the 4.5.5 atomic
   idea).
4. **Bodies out and the client that leaves** (4.7.5; `bp1.mts`, `abort1.mts`, `sig1.mts`).
   `res.writableHighWaterMark` **65,536** (docs: `createServer` option `highWaterMark`
   default "see `stream.getDefaultHighWaterMark()`"). A raw `net` client that **never reads**
   (`c.pause()` after the request) against a handler writing 1,600 fresh 64 KiB buffers (100
   MiB): **honouring** `write()` (`await once(res, "drain", { signal })` with a 500 ms
   `AbortSignal.timeout`) stopped after **60 writes** with `write() == false` and `peak
   writableLength` **0.1 MiB**, `arrayBuffers` 0 MiB (two runs identical); **naive** (the loop
   ignores `false`) made all 1,600 writes with `peak writableLength` **100.0 MiB** and
   `arrayBuffers` **100 MiB** (two runs identical; `env -u NODE_OPTIONS`; **the kernel's
   socket buffers took the first 60 × 64 KiB = 3.75 MiB**: arithmetic, print it as such;
   the first draft of the honour loop with `Promise.race([once(res, "drain"), once(res,
   "close")])` leaked listeners and printed two `MaxListenersExceededWarning`s: **a clinic
   case and a 4.6.4 callback**). A client **abort** during a streamed response
   (`fetch` with an `AbortController`, `pipeline(Readable.from(generator), res)` on the
   server): the order observed was `req.signal abort`, `res close writableFinished=false`,
   `req close complete=true aborted=true`, then **`pipeline rejected
   ERR_STREAM_PREMATURE_CLOSE Premature close`**; the client's read threw `AbortError`
   (three runs identical output). `req.signal.aborted` at the start `false`; **after a
   normal response it stayed `false`** (docs: `message.signal` added **v26.1.0**, changed
   **v26.7.0**: "no longer aborted after the message completes normally"; the docs'
   example passes it to `fetch`). Docs: `req.aborted` and the `'aborted'` event are Stability 0
   (deprecated), `'close'` "emitted when the request has been completed" (changed v16.0.0).
5. **Server timeouts** (4.7.6; `to1.mts`, `to2.mts`). Defaults printed on 26.14.0:
   `headersTimeout` **60000**, `requestTimeout` **300000**, `keepAliveTimeout` **5000**,
   `keepAliveTimeoutBuffer` **1000**, `timeout` **0**, `maxHeadersCount` `null`,
   `maxRequestsPerSocket` 0, `http.maxHeaderSize` 16384, `connectionsCheckingInterval`
   **30000**; the global agent: `keepAlive` **true**, `maxSockets` `Infinity`,
   `maxFreeSockets` 256. **The docs disagree with themselves**: the `createServer`
   option text says `keepAliveTimeout` **Default: 65000** and `server.keepAliveTimeout` says
   **Default: 5000**; the run printed **5000** for `createServer()`, `createServer({})`,
   `new Server()` and `https.createServer()`, and 65000 only when passed. **Print both,
   pick no side**. Docs: `headersTimeout` "default is now the minimum between 60000 or
   `requestTimeout`" (v19.4.0, v18.14.0); `requestTimeout` default 300 s since v18.0.0; both
   "must be a non-zero value to protect against DoS without a reverse proxy"; both
   "respond 408 without forwarding the request to the request listener and then close the
   connection". `server.keepAliveTimeoutBuffer` added v24.6.0 and v22.19.0: "helps reduce
   `ECONNRESET`". **The timers are checked by an interval**: with the default
   `connectionsCheckingInterval` of 30,000 ms a lab test with `headersTimeout: 100` waited
   the 30 s test timeout (a lab test failed once in the prototype: **the writer prints this
   as a pitfall**); with `connectionsCheckingInterval: 50` or 20 the 408 arrived (the
   `createServer` option text: "interval ... to check for request and headers timeout in
   incomplete requests"). With `headersTimeout: 200`, `requestTimeout: 400`,
   `keepAliveTimeout: 150`, `connectionsCheckingInterval: 50`: **slow headers** (request
   line plus one header, then silence) got `HTTP/1.1 408 Request Timeout\r\nConnection:
   close\r\n\r\n`, the socket was destroyed and the **request handler was never called**
   (0 calls); **slow body** (headers complete with `Content-Length: 10`, two body bytes,
   silence) got the same `408` **but the handler had already been called** (1 call: **the
   docs' "without forwarding the request to the request listener" holds for the headers
   case only: print both, pick no side**): the handler's `for await` over `req` **threw
   `ECONNRESET` "aborted"** and `req` emitted `'error'` `ECONNRESET` then `'close'
   complete=false destroyed=true`, `res` closed with `writableFinished=false`. The
   `Keep-Alive` response header is in **whole seconds** (`keepAliveTimeout: 150` sent
   `Keep-Alive: timeout=0`; `2000` sent `timeout=2`; the demo server on default sent
   `timeout=5`). **A `clientError` listener replaces the default**: with
   `server.on("clientError", ...)` that only logged, the 408 was **not sent** and the socket
   **stayed open** (`destroyed false` after 3 s), the handler's `for await` **never
   settled** (the plan author's first probe hung for the 120 s tool limit; **a clinic
   case**; docs: "Listener of this event is responsible for closing/destroying the
   underlying socket"; the `clientError` event received `ERR_HTTP_REQUEST_TIMEOUT`).
   Docs: `clientError` default is a `400`, or `431` for `HPE_HEADER_OVERFLOW`, and "if the
   socket is not writable ... it is immediately destroyed"; the docs' example ends
   `socket.end('HTTP/1.1 400 Bad Request\r\n\r\n')`.
6. **Keep-alive, agents and closing** (4.7.7; `ka1.mts`, `fetch1.mts`, `close1.mts`).
   `http.get` against a counting server, five sequential requests: **global agent: 5
   requests, 1 connection**, `reusedSocket` `false,true,true,true,true`; `new Agent({
   keepAlive: false })` and `agent: false`: **5 connections**, never reused; an own
   `new Agent({ keepAlive: true, maxSockets: 2 })`: 1 connection. **Ten parallel requests
   with `maxSockets: 2`**: right after issuing, **8 queued** in `agent.requests` and **2
   sockets in use**; afterwards 10 requests and 2 free sockets (`agent.sockets`,
   `agent.requests`, `agent.freeSockets` are objects keyed by `host:port:` names: **sum
   the arrays**; the run's `Object.values(...).length` printed key counts, which a writer
   must not use); `agent.destroy()` closes the free sockets. Docs: "the agent now uses
   keep-alive and a 5 second timeout by default" (v19.0.0), `maxFreeSockets` 256,
   "servers may close idle connections", `agent.destroy()` "it is best to explicitly shut
   down the agent when it is no longer needed". **`fetch` and connections** (each scenario
   in its own process, count of server `'connection'` events): five sequential `fetch` +
   `.text()`: **2 connections** (the second request started before the first connection
   was back in the pool; **with a 5 ms pause between requests: 1 connection**, 3 runs
   each, identical; say "observed, cause not shown"); ten parallel: **10 connections**;
   three `/hold` responses (body never ends) whose body was never read: **3 connections**;
   three 768 KiB bodies never read: **3 connections**; **cancelled** (`await
   res.body.cancel()`): 3 connections and **3 closed**; read: 2 connections (nothing
   closed). Conclusion to state only as far as run: an unread or cancelled large body does
   not return its connection to the pool (it holds one or closes it); small bodies fully
   received did not hold the pool in this run (**3 small unread bodies used no new
   connection**: a small body is already in memory: do not generalise). `process.
   versions.undici` **8.12.4**. **Closing** (`close1.mts`): with one idle keep-alive client
   connection and one active (`/hold`): `server.close(cb)` left `listening` **false** and
   the callback **not called**; `closeIdleConnections()` did not call it; a new request got
   `ECONNREFUSED`; **`closeAllConnections()` called it** and the held body failed `terminated`
   with cause `UND_ERR_SOCKET`. Docs: since v19.0.0 `server.close()` "closes idle
   connections before returning"; `closeAllConnections` "forceful ... call it after
   `server.close()`". **Shutdown order is Chapter 4.11's**: one sentence.
7. **`fetch`** (4.7.8; `fetch2.mts`, `fetch3.mts`). `404`: `res.ok` **false**, `status`
   404, `await res.json()` worked: **a 4xx is not a rejection**. Reading a body twice:
   `TypeError: Body is unusable: Body has already been read`, `bodyUsed` true; `clone()`
   gave two readers. `res.body` is a web **`ReadableStream`**; `Readable.fromWeb(r.body)`
   through `pipeline` into a `Writable` delivered `line 0,line 1,line 2`; `for await`
   over `res.body` worked (3 chunks); `res.headers.get("X-Thing")` is case-insensitive;
   `getSetCookie()` `['a=1','b=2']` against `get("set-cookie")` `"a=1, b=2"`. **Redirects**
   (server saw): `301` with GET: `GET /old; GET /new`; **`301` with POST became GET**;
   **`303` POST became GET**; **`307` POST stayed POST** (`POST /temp; POST /new`);
   `redirect: "manual"` returned status **301**, `type` `basic` (not opaque) and the
   `location` header; `redirect: "error"` rejected `TypeError: fetch failed` with cause
   `Error: unexpected redirect`; a loop rejected with cause `Error: redirect count
   exceeded`; **a cross-origin redirect (127.0.0.1 to localhost) dropped the `Authorization`
   header** (`GET /cross auth=Bearer secret; GET /new auth=-`: **a run, not the spec text:
   the WHATWG Fetch URL is blocked in the sandbox; MDN "Using Fetch" is reachable and read**).
   **Timeouts**: `AbortSignal.timeout(100)` made `fetch` reject with a
   **`TimeoutError`** (`DOMException`, `name` `TimeoutError`, message `The operation was
   aborted due to timeout`), **not wrapped in `TypeError: fetch failed`**; `abort()` with
   no reason: `AbortError` `This operation was aborted`; `abort(new Error("user left"))`:
   **that error itself**; a timeout that fires **while the body is being read** (headers
   arrived, `status` 200) rejected `res.text()` with the same `TimeoutError`;
   `AbortSignal.any([timeout, other])` rejected `TimeoutError`. **Two error shapes**
   (fact 8): an aborted or timed-out fetch rejects with **the signal's reason**; a network
   failure rejects `TypeError: fetch failed` with the real error in **`cause`**. A fetch of
   `not a url`: `TypeError: Failed to parse URL from not a url`, cause `TypeError: Invalid
   URL` code `ERR_INVALID_URL`. **`Request`/`Response`**: `new Request(url, { method:
   "POST", headers, body })` has `bodyUsed` false; `Response.json({ ok: true }, { status:
   201 })` has `content-type: application/json`; `typeof WebSocket` **function**,
   `typeof EventSource` **undefined** (docs: `EventSource` Stability 1, behind a flag:
   **named**, the docs' text read). Docs (`globals.json`): "a browser-compatible
   implementation of `fetch()`", "based upon undici, an HTTP/1.1 client written from scratch
   for Node.js", `process.versions.undici`, the `dispatcher` fetch option, "`setGlobalDispatcher`
   ... affect both undici and Node.js" (needs the npm package: named), `FormData`,
   `Headers`, `Request`, `Response` globals, no longer experimental v21.0.0. The docs have
   **no** timeout, redirect or keep-alive text for `fetch`: the book says so and cites MDN
   for the standard behaviour it ran.
8. **Names, certificates and connection errors** (4.7.9; `err1.mts`, `dns1.mts`,
   `tls1.mts`). **Error shapes seen by a client** (a table of the saved lines):
   closed port: `fetch` `TypeError: fetch failed <- Error: connect ECONNREFUSED
   127.0.0.1:PORT [ECONNREFUSED]`; `http.get` `ECONNREFUSED`, `syscall` `connect`;
   **server destroyed the socket after `write("partial")`** (headers had arrived): `fetch`
   resolved (status 200) and `await r.text()` rejected `TypeError: terminated <-
   SocketError: other side closed [UND_ERR_SOCKET]`; `http.get`: the response emitted
   `'error'` **`ECONNRESET` "aborted"** and `'close'` with `res.complete` **false**;
   **server destroyed the socket before answering**: `fetch` `TypeError: fetch failed <-
   SocketError: other side closed [UND_ERR_SOCKET]`; `http.get` request `'error'`
   **`ECONNRESET` "socket hang up"**; unknown host: `fetch failed <- Error: getaddrinfo
   ENOTFOUND no-such-host.invalid [ENOTFOUND]`; `dns.lookup` `ENOTFOUND` `syscall`
   `getaddrinfo`; **`dns.resolve4` `ENOTFOUND` `syscall` `queryA`**. **`dns.lookup` waits
   in the pool** (`dns1.mts`: four `pbkdf2` jobs of 1,500,000 iterations then
   `dns.promises.lookup("localhost")`, default pool of 4): the lookup finished at position
   **3, 2, 2 of 5** (three runs); with `UV_THREADPOOL_SIZE=8` at position **1, 1, 1**;
   `dns.getDefaultResultOrder()` **`verbatim`**; `lookup("localhost")` `{ address:
   '127.0.0.1', family: 4 }` (this sandbox's `/etc/hosts`; the writer prints only the
   position lines). Docs (`dns.json`): `lookup` "implemented as a synchronous call to
   `getaddrinfo(3)` that runs on libuv's threadpool"; "various networking APIs will call
   `dns.lookup()` internally"; `resolve*` "do not use `getaddrinfo(3)` ... do not use the
   libuv threadpool" and ignore `/etc/hosts`: **the book states it from the docs and
   runs only `lookup` in the pool; `resolve` against a real resolver is not run** (the
   sandbox has no resolver; a local UDP DNS server is out of scope). **TLS** (`tls1.mts`;
   `openssl req -x509 -newkey rsa:2048 -nodes ... -subj "/CN=localhost" -addext
   "subjectAltName=DNS:localhost,IP:127.0.0.1"`): `https.createServer({ key, cert })`; a
   client with **no `ca`**: `fetch` `TypeError: fetch failed <- Error: self-signed
   certificate; if the root CA is installed locally, try running Node.js with
   --use-system-ca [DEPTH_ZERO_SELF_SIGNED_CERT]`; `https.get` `DEPTH_ZERO_SELF_SIGNED_CERT`;
   `https.get(url, { ca: cert })` `200 secure hello`; connecting to `127.0.0.1` with `ca` but
   `servername: "wrong.example"`: **`ERR_TLS_CERT_ALTNAME_INVALID`** `Hostname/IP does not
   match certificate's altnames: Host: wrong.example. is not in the cert's altnames:
   DNS:localhost, IP Address:127.0.0.1`; `tls.connect({ ca, servername })`: `getProtocol()`
   **`TLSv1.3`**, `authorized` **true**, cipher `TLS_AES_256_GCM_SHA384`, `alpnProtocol`
   `false`, peer certificate subject `CN` `localhost`; **`NODE_EXTRA_CA_CERTS=cert.pem`
   made `fetch` succeed** (200: the variable is read at start-up; it is how a corporate
   CA reaches `fetch` too; docs not fetched: **named from the run**). **Never
   `rejectUnauthorized: false`** (Part 08; not run). Docs (`https.json`, `tls.json`) read for
   `https.createServer`, `tls.connect` options and the version note only. **Error codes
   table** (docs `errors.json`, one line each: `EADDRINUSE`, `ECONNREFUSED`, `ECONNRESET`,
   `EPIPE`, `ETIMEDOUT`, `ENOTFOUND`): the book adds a column "worth a retry?" as the
   author's **judgement, not a docs claim**.
9. **The request context across a real server** (4.7.10; `als1.mts`, `dc1.mts`). A
   handler starts `als.run({ id }, ...)` and records `getStore()` at: the handler (**A1**),
   `req.on("data")` (**A1**), **`req.on("end")` (`none`)**, after `await sleep` (**A1**),
   after `await fetch(...)` of a second server (**A1**), after `for await (const _ of
   req)` (**A1**), `res.on("finish")` and `res.on("close")` (**A1**), and the server's
   `'connection'` event (**`none`**: it runs before any request). Two concurrent requests
   (A1, B2) never mixed (three runs identical, md5 equal). **The `end` listener lost the
   context while the `data` listener kept it**: the `data` event fired in the context of
   the code that called `req.on("data")` (adding a listener calls `resume()`, which
   schedules the flow; **fits, not shown**); `'end'` is emitted from the parser's context
   (**fits the 4.6 rule "the context of the code that calls `emit`"; say "fits"**). **The
   repair is the 4.6 one: `await` (a promise continuation keeps its place), or
   `AsyncLocalStorage.bind`**. **`enterWith` in a request handler** (three requests on one
   keep-alive connection through `maxSockets: 1`): the handler saw `E1`; **the next two
   requests (no context) saw `none`** by default (no leak into the next request on the
   same connection); **under `--no-async-context-frame` they saw `E1`, `E1`** (the leak the
   4.6 review left as "not verified"); the same flag printed the identical table for
   the `run` case. So the lab keeps `run` and says why. **`diagnostics_channel`** built-in
   HTTP channels (`dc1.mts`, subscribed with `diagnostics_channel.subscribe`): for an
   `http.get` against a server, in this order `http.client.request.created` (message keys
   `request`), `http.client.request.start` (`request`), `http.server.response.created`
   (`request`, `response`), `http.server.request.start` (`request`, `response`,
   `socket`, `server`), `http.server.response.finish` (same four), `http.client.
   response.finish` (`request`, `response`); **a `fetch` to the same server fired the three
   `http.server.*` events and none of the `http.client.*` events** (the client side of
   `fetch` is undici, not `node:http`; observed). Docs (`diagnostics_channel.json`): the
   HTTP channels are Stability 1; names listed. Keeps 4.6.9's promise.
10. **The lab prototype** (4.7.11, 4.7.12; scratch `ao47`, `acme-orders/server/`). Files
    written afresh by the section writers from these shapes (**the prototype is not
    copied into the repo**; its lines over 90 characters are the writers' to wrap):
    - `server/src/http/body.mts`: `HttpError(status, code, message)`, `BodySource`
      (`headers` plus `AsyncIterable<Uint8Array>`: **so a test can hand it less than an
      `IncomingMessage`**), `readBody(source, limit)` (declared length checked first, then the
      counted bytes; throws the 413 `HttpError`), `readJsonBody` (400 `BAD_JSON`).
      `server/test/body.test.mts`: **4 tests** (a body at the limit is whole; one byte over is
      413; a declared length over is refused with **zero reads**; bad JSON is 400 and good JSON
      parses). No port.
    - `server/src/http/http-server.mts`: `OrderServerOptions { store, exportLines, bodyLimit?,
      headersTimeout?, requestTimeout?, keepAliveTimeout?, checkIntervalMs? }`,
      `createOrderServer(options): Server` (a path switch: `GET /health`, `POST /orders`,
      `GET /orders/:ref`, `GET /orders/export` streamed with `pipeline(exportLines(), res)`;
      404, 405 with `allow`, 400, 413 with `Connection: close`, 500 with no detail; **one
      `withContext` per request at the edge** with a `x-request-id` header accepted only if it
      matches `^[\w.-]{1,64}$` (else `randomUUID()`), the same id echoed in the response,
      `x-tenant-id` the same way, default `unknown`), `listen(server, port = 0, host)`
      (`once(server, "listening")`: a bind error rejects it), the three timeouts passed
      explicitly and `connectionsCheckingInterval` from `checkIntervalMs` (default 30,000).
      `server/test/http-server.test.mts`: **8 tests** (201, `location`, `x-request-id` header,
      the store holds it; bad JSON and a bad order are 400 and store nothing; an oversize body is
      413 declared **and** streamed chunked, `Connection: close`; 404, 405 with `allow`,
      `/health`; the export streams the source as NDJSON; **a client that leaves destroys the
      export source** (`{ timeout: 30_000 }`; a `Readable` that never ends); **a slow head is
      408 and never reaches a route** over a raw socket with `headersTimeout: 100`,
      `requestTimeout: 200`, `checkIntervalMs: 20`; **ten concurrent POSTs each keep their own
      request id** (five client-supplied, five generated; stored through
      `withEvents`/`ServerEvents` of 4.6; ten distinct ids)). Every test starts a real store
      in a `mkdtemp` folder and a real server on port 0 and removes both.
    - `server/src/http/api-client.mts`: `createApiClient({ baseUrl, timeoutMs, attempts?,
      baseDelayMs? })` with `getOrder(ref, signal?)` (404 is `undefined`) and
      `putOrder(order, signal?)`; **one `AbortSignal.timeout` per try**, combined with the
      caller's with `AbortSignal.any`; the reply is **always read** (`res.text()`); `>= 500` and
      network failures become `AppError("SUPPLIER_UNAVAILABLE", ..., { retryable: true,
      cause })`, `>= 400` a `ValidationError` (not retried), a caller's abort is passed
      through unchanged and **never retried**; `x-request-id` from `getContext()`; retries by
      **`retry` from `#lib/retry.mts`** (see deviation 3). `server/test/api-client.test.mts`:
      **7 tests** (found and 404; a 503 retried to success, 3 calls; a 400 not retried, 1 call;
      a refused connection: `AggregateError` of 3 `SUPPLIER_UNAVAILABLE` whose cause chain ends
      `ECONNREFUSED`; a server that never answers: per-try `TimeoutError`, 2 calls; a caller's
      abort: `AbortError`, 1 call; the context's request id arrives in `x-request-id`, and none
      without a context). A stub `createServer` per test, port 0, `closeAllConnections` in
      `finally`; `{ timeout: 30_000 }` on every test; `baseDelayMs: 1`.
    - `server/bin/serve.mts` (`parseArgs`: `--dir`, `--port` default **3661**; `ServerEvents`
      with one `order.stored` listener that prints `stored <ref> for request <id>`;
      `exportLines` is `createReadStream` of the store's log (**the export route streams the
      raw NDJSON log, superseded lines included: deviation 2**); no signal handling: Chapter
      4.11), and the script `"dev:server": "node server/bin/serve.mts --dir .dev-orders"` in
      `acme-orders/package.json` (+ `.dev-orders/` in the repository `.gitignore`).
    - Typecheck: `tsc -p server` clean; `npm run typecheck` exit 0.
    - **Mutants** (scratch; all killed): body cap on bytes removed fails **2** (unit and
      streamed 413); declared-length check removed fails **1** (zero reads); `withContext`
      removed from the handler fails **1** (the ten-ids test); `Connection: close` on 413
      removed fails **1** (after the assertion was added: before it, **0**: a surviving mutant
      that the first draft had); `connectionsCheckingInterval` not passed fails **1 by the 30 s
      timeout** (cancelled; the slow-head test); `AbortSignal.any` replaced by the deadline
      alone fails **1** (the abort test, 2 s: it waited for the deadline); a 400 made retryable
      fails **1**; the request-id header not sent fails **1**. **Surviving** (to list in the
      labs): the `405` `allow` text, `x-tenant-id` handling (not asserted), the 500 body, the
      `location` encoding.
11. **Counts** (scratch `ao47`): baseline **381** (15.6 s) + 12 (Lab A: 4 + 8) = **393**;
    + 7 (Lab B) = **400**; `npm test` **400 of 400, 13.3 s and 12.9 s**; `npm run typecheck`
    exit 0; `node --test server/test/` **94** (75 before; 87 after Lab A); the three new
    files run ten times in a row: 19 of 19 each time. A lab test that failed once in the
    prototype (the slow-head test with the default check interval: 30 s) is fact 5.

Not verified (the book says "not run" where a section needs the claim): Windows and macOS
(`EADDRINUSE` text, socket buffers), the connection reuse of `fetch` beyond the counted
scenarios and its cause, **undici 8.14.1** (8.12.4 bundled is what ran), a proxy of any
kind, `ETIMEDOUT` on connect, HTTP/2, WebSocket, `Expect: 100-continue`, pipelined
requests, `431` and `maxHeaderSize`, request smuggling, the `keepAliveTimeout` docs
conflict beyond the printed values, `server.maxConnections`, `autoSelectFamily` ("happy
eyeballs": the `net` docs name the default functions; **not run**), `dns.resolve` against a
resolver, `NODE_EXTRA_CA_CERTS` beyond the one run, cipher and protocol negotiation beyond
the printed `TLSv1.3` line, the cost of `AsyncLocalStorage` per request (4.6.10's loop is
the only measurement), throughput and latency of the lab server (4.9 owns a load run),
Node.js 26.15.1.

## Sections (16)

| # | Section | File | Anatomy item | Words |
| --- | --- | --- | --- | --- |
| 1 | Why this matters, objectives, prerequisites | 4.7.01-why-this-matters.md | 1, 2 | 170 |
| 2 | Sockets: `node:net`, ports and bytes that are not messages | 4.7.02-sockets-net.md | 3 | 380 |
| 3 | `http.createServer`: a request and a response are streams | 4.7.03-http-server.md | 3 | 380 |
| 4 | Reading a request body: size caps and `413` | 4.7.04-body-caps.md | 3 | 370 |
| 5 | Writing a response: backpressure over a socket and the client that leaves | 4.7.05-backpressure-disconnect.md | 3 | 370 |
| 6 | Server timeouts: `headersTimeout`, `requestTimeout`, `keepAliveTimeout` | 4.7.06-server-timeouts.md | 3 | 370 |
| 7 | Keep-alive, `http.Agent` and closing a server | 4.7.07-keepalive-agent.md | 3 | 380 |
| 8 | `fetch`: undici, bodies, redirects and deadlines | 4.7.08-fetch.md | 3 | 430 |
| 9 | Names, certificates and connection errors | 4.7.09-dns-tls-errors.md | 3 | 410 |
| 10 | The request context across a real server | 4.7.10-context-http.md | 3 | 390 |
| 11 | Guided lab A: the order HTTP server | 4.7.11-lab-http-server.md | 4 | 390 |
| 12 | Guided lab B: an API client with a deadline, retry and the request id | 4.7.12-lab-api-client.md | 4 | 370 |
| 13 | Common mistakes and debugging clinic | 4.7.13-common-mistakes.md | 5 | 220 |
| 14 | Exercises (6) | 4.7.14-exercises.md | 6 | 130 |
| 15 | Interview (10) and quiz (9) | 4.7.15-interview-quiz.md | 7, 8 | 290 |
| 16 | Summary, cheat sheet, answer key | 4.7.16-summary-answer-key.md | 9, 10 | 850 |

Total **5,900** prose words (headings count), under the Part plan's 6,400 and 1,100 under
the 7,000 cap **on purpose**: chapters 4.4, 4.5 and 4.6 each grew **500 to 900 words** in
their review fix passes (4.4 by 1,021 words, 4.5's plan of 6,180 ended at 6,916, 4.6's 5,920
ended at 6,471 after a 5,833 first draft), mostly in the answer key and in text added for
review findings; the plan therefore asks for a chapter that lands near 5,900 and ends
**below 6,800 after review**. The answer key is planned at **850** (the six solutions
printed in full as the 4.4 and 4.5 reviews required, quiz answers with section numbers,
interview notes as short paragraphs). Section ceilings are +8% of the target (sum 6,372);
**writers land on target, not on ceiling** (4.5's core sections landed 40 to 230% over
their plan; 4.6's landed on it). Shape as 4.1 to 4.6: nine core sections (2 to 10), two
labs, clinic, exercises, one questions file, one answers file. **Deviation 1**: nine core
sections cover the outline's list; **proxies, HTTP/2, WebSocket and `EventSource` are
named in one sentence each** (the Part plan lists them as named only), `node:tls` appears as
**one run** inside 4.7.9, and **request context** over `http.createServer` is its own
section because 4.6 deferred it by name. **If the chapter lands over 6,800 after the
writers return**, trim in this order: 4.7.9's TLS run (keep the four codes as a table of
saved lines), 4.7.7's `closeIdleConnections` run (keep the docs sentence), 4.7.10's
`diagnostics_channel` paragraph (4.6.9 named it; keep one sentence and the fetch
observation), 4.7.8's `Request`/`Response` constructor sentence and the `getSetCookie`
line, 4.7.3's chunked wire text, 4.7.6's `keepAliveTimeoutBuffer` sentence. No core
section may be merged away: each teaches one idea.

### Section detail

Each core section follows the nine teaching steps of course/style-guide.md section 2; a
step that does not apply gets one sentence. Examples live in `examples/4.7/` (small,
runnable with `node file.mts` from the repository root, type-checked by `npm run
typecheck:examples` after the writer of 4.7.1 adds the include as 4.6 did, **no import of
`acme-orders`**), each with a saved `*-output.txt` (and `-output-run1.txt` where a number
varies), a pasted `text` block equal to the saved file line for line, a check script mapping
every block to a file, and one `probe-*.sh` per section that runs its examples twice (4.1 to
4.6 practice). **The 4.6.3 lesson (4.6 review): every prose pointer to a printed command or
output must be followed by its block**, and every wire text (`HTTP/1.1 ...`) the prose
quotes is in a block. Memory examples run as `env -u NODE_OPTIONS node ...` and print
`NODE_OPTIONS ""` first. Every example opens a server on **port 0**, prints `PORT` where the
port would print, closes everything in `finally` (`server.closeAllConnections()` then
`close()`), and runs under `timeout`. Crash and hang modes (a `clientError` listener that
never closes) run behind a mode argument with a bounded `Promise.race` (**no example may
hang**: the plan author's `to2.mts` hung a 120 s tool call once).

1. Why this matters, objectives, prerequisites (170). Scenario: Acme Orders can store an
   order (4.5) and say who caused it (4.6), but nothing outside the process can ask it for
   one. A supplier system will `POST` orders, a dashboard will `GET` them, and a flaky
   network sits between. Six questions, each run later: what is a connection and why does a
   socket not deliver messages (4.7.2); what do `req` and `res` give you (4.7.3); how big a
   body will you accept and what do you do with a bigger one (4.7.4); what happens to a
   slow reader and to a client that leaves (4.7.5); which timeouts protect the server (4.7.6);
   what does `fetch` do for you and what must you do (4.7.7, 4.7.8, 4.7.9); and where is
   the request id on the way through (4.7.10). Six objectives (open a TCP server on a free
   port and name the three errors you meet; read a body under a cap and answer 413; stream
   a response without buffering it and stop work when the client leaves; set and explain
   the server timeouts; call a service with `fetch`, a per-try deadline and a retry that
   does not repeat a client mistake; carry a request id from the server's edge to a
   client call). Chapter heading and `::: version` box: Node.js 26.14.0 (v26.15.1 current,
   pin kept: versions.md), undici 8.12.4 bundled (`process.versions.undici`), TypeScript
   6.0.3, `@types/node` 26.6.6, tsx 4.23.15 (`npm test` only), OpenSSL 3.0.13 (the TLS
   example only), Linux x86_64, 4 CPUs, root; **"`req.signal` was added in v26.1.0 and
   changed in v26.7.0; `fetch` is stable since v21.0.0 and its docs page names undici but
   has no timeout or redirect text; the docs' `keepAliveTimeout` default is 65000 in one
   place and 5000 in another (run: 5000); `server.keepAliveTimeoutBuffer` is v24.6.0; the
   built-in HTTP `diagnostics_channel` channels are Stability 1; proxy support through
   environment variables is Stability 1.1, v24.5.0 (not run)"**; the `NODE_OPTIONS` and
   egress-proxy sentences in one clause each. No terms; no run output. The 4.7.1 writer adds
   a "Runtime facts checked locally (Chapter 4.7, 2026-12-21, Node.js 26.14.0)" block to
   `course/versions.md` (rows listed under Versions).

2. Sockets: `node:net`, ports and bytes that are not messages (380). Motivation: everything
   in this chapter sits on a TCP connection; HTTP is a text convention on top of it, and the
   first surprise is that a socket hands you bytes in pieces of its own choosing. Intuition:
   a **pipe of water, not a stack of letters** (the 4.4 intuition: here the pipe runs between
   two machines): you can count the water, not the letters. Defines **socket; `node:net`** (a
   `net.Socket` is a `Duplex` stream, 4.4, for one TCP connection; a `net.Server` is an
   `EventEmitter`, 4.6, that emits `'connection'` with a socket per client; a **port** is the
   number that picks a program on a machine; **`listen(0)`** asks the OS for a free port and
   `server.address()` tells which; the **`error` codes** `EADDRINUSE` (a second `listen` on the
   same port) and `ECONNREFUSED` (a connect to a port nobody listens on)). Runs:
   `examples/4.7/net-basics.mts` (fact 1): the echo server on port 0, the `for await` client,
   `EADDRINUSE` caught with `once(server, "error")` (**the line to print: the message with the
   port replaced by `PORT`**), `ECONNREFUSED` with `syscall`; `examples/4.7/chunks.mts`
   (fact 1): two writes arrive as one `'data'` event, one 1 MiB write as 17 (loopback
   sample); `examples/4.7/raw-http.mts` (fact 1): the handwritten request on a `net` socket
   against an `http` server and the printed response text (**HTTP is text**). The 4.4
   `frameDecoder` is the cure for "pieces of its own choosing" (one sentence, the 4.4
   review's "feeds `Buffer`s"). What-ifs: `net.connect` with a host name resolves it first
   (4.7.9); `allowHalfOpen` (named, docs); `server.maxConnections` (named, **not run**);
   Unix domain sockets (named, `listen(path)` in the docs). Common mistake: assuming one
   `write` is one `'data'`; hard-coding a port (`EADDRINUSE` in CI: port 0). Trade-off: a raw
   `net` server for your own binary protocol; `http` for everything a browser or `curl`
   speaks. Performance: a `'data'` chunk is up to 64 KiB here (printed). Security: a
   listening port is exposed to whatever can route to it: bind to `127.0.0.1` for a local
   tool (Part 08 owns firewalls). Testing: port 0 and read the port back; `once(server,
   "listening")` attached **before** `listen` (4.2.12). Terms: `socket; node:net`, `listen;
   port 0; EADDRINUSE` (one row each). Cross-references: 1.7.5, 4.1.5, 4.3, 4.4.2, 4.4.9,
   4.6.5, Chapter 4.9 (forward: a cluster shares the listening socket).

3. `http.createServer`: a request and a response are streams (380). Motivation: the whole
   `http` API is a parser on a socket that hands your function two stream-shaped objects; once
   that is clear, every later limit is a stream rule. Intuition: a **counter with a bell** (the
   request listener is the clerk who comes when the bell rings; the customer may still be
   talking, which is why `req` is a stream). Defines **`node:http` server; `IncomingMessage`;
   `ServerResponse`** (`createServer(options?, listener)` returns an `http.Server`, a
   `net.Server` that parses each connection; the listener gets `req`, a `Readable` with
   `method`, `url`, lowercase `headers` and `socket`, and `res`, an `OutgoingMessage` (**not**
   a `Writable`, 4.4.9, though `pipeline` takes it) with `statusCode`, `setHeader`, `write` and
   `end`; **headers are sent with the first `write` or `end`**; **`Content-Length` against
   chunked**: `end(body)` alone sets a length, two `write`s make `Transfer-Encoding: chunked`).
   Runs: `examples/4.7/messages.mts` (fact 2): the listener's printed facts, the wire text
   of three responses (`Content-Length`, chunked, `ERR_HTTP_HEADERS_SENT`), the duplicate-header
   join, `new URL(req.url, "http://localhost")`; a `fetch` showing the client's default header
   names. **Keeps 4.4's "HTTP chunking uses other rules (Chapter 4.7)"**: one sentence
   and the printed `3\r\nabc\r\n0\r\n\r\n`. What-ifs: a Route Handler (Section 3.7) is the
   framework's version of this listener (one sentence); `server.on("request")` instead of
   the listener argument (named, same thing); `HEAD` and `statusMessage` (named). Common
   mistake: `res.setHeader` after the first `write`; treating `req.url` as a URL; forgetting
   `res.end()` (the request never completes: the 4.7.6 timeouts are the backstop); reading
   `req.headers.cookie` as one value when it may be joined. Trade-off: `node:http` for a
   service this small and to learn; a framework (Part 05) for routing, middleware and
   validation. Performance: no claim. Security: `req.url` and every header are attacker
   input; validate before use (Part 08). Testing: a real server on port 0 and `fetch`, not a
   mock of `req`. Terms: `node:http` server (one row, includes `IncomingMessage` and
   `ServerResponse`). Cross-references: 3.7, 4.4.9, 4.6.5, 4.7.2, Chapter 5.1 (forward).

4. Reading a request body: size caps and `413` (370). Motivation: the body is the part of the
   request an attacker controls the size of, and `await req.text()` does not exist; a service
   that buffers a body of any size is a memory limit waiting to be tested. Intuition: a
   **bouncer counting people through the door**, not weighing the queue outside. Defines
   **request body cap (413)** (the two checks: the declared `Content-Length` before reading,
   and a running count of the bytes that arrive, because a chunked body declares nothing;
   `413 Content Too Large`; set `Connection: close` on the refusal; a throw out of a
   `for await` over `req` destroys the request, and the `413` still goes out because `res`
   keeps its socket). Runs: `examples/4.7/body-cap.mts` (fact 3, modes `declared`,
   `counted`, `chunked`): the three client bodies against a 1,024-byte cap with the
   printed statuses and the overshoot of the counted case (the cap is checked after the
   chunk arrived); `examples/4.7/body-destroy.mts` (fact 3): `req.destroyed` and
   `req.socket` after the early exit, and `iterator({ destroyOnReturn: false })`;
   `examples/4.7/upload-cap.mts` (fact 3): the streamed upload with a counting `Transform`
   and `pipeline(req, cap, createWriteStream)`, **and the partial file left on disk**
   (print the size; say a rename-on-success writes it safely: 4.5.5, one sentence).
   **The lab's `body.mts` is printed in 4.7.11, not here**: this section runs the idea in
   examples. What-ifs: a body that is JSON (parse after the cap; `readJsonBody`, 4.7.11);
   `content-length` that lies (a short body leaves the parser waiting: 4.7.6's
   `requestTimeout`; **named, not run**); `multipart` (named, not taught). Common mistake:
   `Buffer.concat` of an uncapped array; counting characters of a decoded string instead of
   bytes; checking only `Content-Length`; reading after the `413`. Trade-off: buffer under a
   small cap for JSON; **stream to disk or onward** for anything big. Performance: a cap
   bounds memory per request, **not** the number of requests (4.7.6 and Part 08). Security:
   the cap is a denial-of-service control and the one number every server must set;
   request smuggling (what the unread rest of a body can become on a reused connection) is
   Part 08, one sentence. Testing: a unit test with an async iterable (no socket) and one
   real round trip (lab). Terms: `request body cap (413)` (one row). Cross-references:
   4.4.4, 4.4.7, 4.5.5, 4.6.5, 4.7.3, 4.7.6, Chapter 8 (forward).

5. Writing a response: backpressure over a socket and the client that leaves (370).
   Motivation: 4.4 taught backpressure between a file and a socket; here the other end is a
   person on a bad connection, and a response that ignores `false` is the textbook way to
   run a server out of memory. Intuition: **a tap and a bucket you carry across a field**:
   if the bucket is full you stop the tap; if the person walks away you must notice and
   stop too. Defines nothing new in the glossary (`backpressure (Node stream sense)` is
   4.4's row; this section **extends it to `ServerResponse`**: `res.write()` returns
   `false` past `writableHighWaterMark` (65,536 here), `'drain'` says go on; **`req.signal`**
   aborts when the client goes away; `pipeline(source, res)` rejects with
   `ERR_STREAM_PREMATURE_CLOSE` and destroys the source). Runs:
   `examples/4.7/backpressure.mts` (fact 4, modes `honour`, `naive`, `env -u NODE_OPTIONS`):
   a raw client that never reads, 60 writes against 1,600, 0.1 MiB against 100.0 MiB;
   `examples/4.7/client-leaves.mts` (fact 4): the abort order (`req.signal`, `res close`,
   `req close`, `pipeline rejected`), then a normal response leaving `req.signal.aborted`
   `false`. **Keeps 4.4's "a reader that never reads leaves a sender stalled"** and "a failed
   stage must release the client's socket": cite them. What-ifs: `req.on("close")` and the
   Stability 0 `'aborted'` (named); `res.writableEnded`; **`await once(res, "drain")` with
   a signal** (the 4.6.5 form; **not** `Promise.race` of two `once`s: the draft that did
   leaked listeners and warned, a one-sentence 4.6.4 callback). Common mistake: ignoring
   `write()`'s return; no `signal` on the work a request starts (a database call that
   outlives the client); an `async` handler whose rejection nobody catches (4.8 owns the
   policy: here `.catch` once at the edge, 4.7.11). Trade-off: `pipeline` for a stream
   source; the write loop with `drain` when you build the chunks yourself. Performance:
   memory per slow client is bounded by the mark plus the kernel's buffers (arithmetic from
   the saved numbers: 60 × 64 KiB = 3.75 MiB). Security: a slow reader is a resource
   attack; the only bound run here is the honour loop's own `AbortSignal.timeout`; whether
   a server timer of 4.7.6 would end a response being written slowly is **not run**
   (`server.timeout` is 0 by default: say so and name the docs).
   Testing: count writes and `writableLength`, never time; a raw client that does not read.
   Terms: none new. Cross-references: 1.7.5, 4.4.3, 4.4.4, 4.4.7, 4.4.9, 4.6.5, 4.7.3,
   4.7.6, Chapter 4.10 (forward: a held buffer in a heap snapshot).

6. Server timeouts: `headersTimeout`, `requestTimeout`, `keepAliveTimeout` (370). Motivation:
   a connection that sends nothing costs a socket and a parser until someone closes it; the
   server has four timers, and one setting decides how late they fire. Intuition: **the
   doorman's rules**: how long to wait for the person to say who they are (`headersTimeout`),
   how long for the whole order (`requestTimeout`), how long to keep a table for a regular
   (`keepAliveTimeout`), and how often the doorman looks at the clock
   (`connectionsCheckingInterval`). Defines **server timeouts** (the three above, their
   printed defaults 60,000, 300,000 and 5,000 ms and the 30,000 ms check interval; a request
   that is too slow gets **`408 Request Timeout`** and the socket is destroyed; `server.timeout`
   is an idle-socket timer and is 0; the `Keep-Alive: timeout=N` response header is in **whole
   seconds**; **the `clientError` listener replaces the default reply**). Runs:
   `examples/4.7/timeouts.mts` (fact 5, modes `slow-headers`, `slow-body`, `idle`): defaults
   printed; `408` and zero handler calls for slow headers, `408` and **one** handler call for
   slow body with `ECONNRESET` inside the handler; the `Keep-Alive` header values;
   `examples/4.7/client-error.mts` (fact 5, modes `default`, `listener`): the default 408 against a
   listener that only logs (**bounded by `Promise.race` with a 3 s timer so it prints
   "still open after 3000 ms" instead of hanging**). **Docs against run** (print the docs'
   sentences and the run's counts in one block, pick no side): the 65000 against 5000
   `keepAliveTimeout` default; "without forwarding the request to the request listener"
   against the slow-body handler call. What-ifs: a reverse proxy in front (the docs' own DoS
   caveat; Chapter 4.11 and Part 09 name nginx/ALB: **one sentence, nothing run**);
   `keepAliveTimeoutBuffer` (v24.6.0, named, one sentence); `maxRequestsPerSocket` (docs,
   named). Common mistake: `headersTimeout: 100` in a test with the default check interval
   (the test waits 30 s: **the lab's own first test failed this way**); a `clientError`
   listener that does not end the socket; a `keepAliveTimeout` shorter than a load
   balancer's (the `ECONNRESET` of 4.7.7). Trade-off: short header timeouts and a body cap
   exposed to the internet; longer ones behind a trusted proxy. Performance: none
   measured. Security: this is the slow-client (Slowloris) control, set by default since
   v18 (docs: 300 s); say "a hostile client can still hold many sockets for up to those
   times" and name Part 08. Testing: set the check interval to 20 to 50 ms, use a raw socket,
   assert the status line and the handler count, never the elapsed time. Terms: `server
   timeouts` (one row; the three names and the interval explained inside). Cross-references:
   4.5.12 (none), 4.6.3, 4.7.4, 4.7.5, 4.7.7, Chapter 4.8 (forward: the timeouts become
   configuration), Chapter 4.11 (forward).

7. Keep-alive, `http.Agent` and closing a server (380). Motivation: opening a connection
   costs round trips and a socket; reusing it is the default and its failures (`ECONNRESET`
   from a server that closed first) are a client's most common intermittent error. Intuition:
   **a taxi that waits at the kerb** for the next fare: cheaper than calling a new one, and
   sometimes the driver has just left. Defines **keep-alive; `http.Agent`** (HTTP/1.1 keeps
   a connection open for the next request; an `Agent` is the client-side pool: it keeps
   sockets per `host:port`, `maxSockets` caps the busy ones and **queues** the rest in
   `agent.requests`, `maxFreeSockets` the idle ones; the global agent has `keepAlive` true
   since v19; `agent: false` or `keepAlive: false` means one connection per request; the
   server's `keepAliveTimeout` is when it closes an idle one; **a server may close a socket
   the client is about to reuse**: that is the `ECONNRESET`; `server.close()` stops
   `listen`ing and closes idle connections, `closeIdleConnections()` and
   `closeAllConnections()`). Runs: `examples/4.7/keepalive.mts` (fact 6): five requests,
   1 connection against 5, `reusedSocket`, ten parallel with `maxSockets: 2` (8 queued, 2
   in use), `agent.destroy()` (sum the arrays, never `.length` of the object);
   `examples/4.7/fetch-connections.mts` (fact 6, one scenario per process via a mode
   argument): five sequential `fetch`es used 2 connections and 1 with a 5 ms pause; ten parallel
   10; three unread big bodies 3; cancelled 3 and 3 closed (**say: observed; cause not
   shown**); `examples/4.7/close.mts` (fact 6): `close()` alone, then
   `closeIdleConnections()`, then `closeAllConnections()` with the order of what ended and the
   held body's `UND_ERR_SOCKET`. **Chapter 4.11 owns the shutdown order**: one sentence, no
   procedure. What-ifs: `Connection: close` per request; a custom `Agent` for a
   per-host limit; `keepAliveTimeoutBuffer` (4.7.6). Common mistake: `new http.Agent()` per
   request (no reuse and a leak of free sockets); never calling `agent.destroy()` when
   you are done (the docs advise it; they also say idle pooled sockets are unref'd so they
   do not keep the process alive: **docs only, not run**); an `ECONNRESET` blamed on the network when the idle timeouts are
   mismatched. Trade-off: a shared agent for a service that calls one host a lot;
   `agent: false` for a one-off script. Performance: fewer connections (printed counts), **no
   latency claim** (not measured). Security: a keep-alive connection is one trust decision,
   made once; never route two users' requests on one connection by hand (Part 08). Testing:
   count the server's `'connection'` events and assert the count, not the time. Terms:
   `keep-alive; http.Agent` (one row; `closeIdleConnections` explained inside). Cross-
   references: 4.1.5, 4.6.4, 4.7.3, 4.7.6, 4.7.8, Chapter 4.11 (forward), Chapter 4.9
   (forward).

8. `fetch`: undici, bodies, redirects and deadlines (430). Motivation: `fetch` is the HTTP
   client you have in the browser, so it is the one you reach for in Node.js; it keeps
   the browser's rules (a 404 is not an error, a body is read once) and adds failure
   shapes you must tell apart. Intuition: **a courier** who brings back an envelope at
   once (the headers) and the contents later (the body); if you do not open the envelope the
   courier waits at your door (the connection). Defines **`fetch` (undici); `Request`,
   `Response`, `Headers`** (Node's global `fetch` is built on undici, an HTTP/1.1 client; its
   version is `process.versions.undici`; it resolves at the **headers**, a `4xx`/`5xx` is
   a resolved `Response` with `ok` false; the body is a web `ReadableStream` (3.7.6; the
   bridge `Readable.fromWeb` is 4.4's) that can be read **once** (`clone()` for two
   readers) and **must be read or cancelled** so the connection returns to the pool;
   **redirects**: `redirect: "follow"` is the default, `301` and `303` turn a `POST` into a
   `GET`, `307` keeps it, `"manual"` hands you the `301` and its `location`, `"error"`
   and a loop reject; a cross-origin redirect dropped `Authorization` in the run; **fetch
   timeout with `AbortSignal.timeout`**: `signal: AbortSignal.timeout(ms)` ends the
   request **and the body read** with a `TimeoutError`; `AbortSignal.any` joins a
   deadline with a caller's signal (1.7.5 owns both: one sentence each, here the run); the
   **two error shapes**: aborted or timed out rejects with the signal's reason, a network
   failure rejects `TypeError: fetch failed` with the real error in `cause`). Runs:
   `examples/4.7/fetch-basics.mts` (fact 7): the 404, the double read, `clone`, the stream
   through `Readable.fromWeb` and `pipeline`, a `ReadableStream` upload with and without
   `duplex: "half"`; `examples/4.7/fetch-redirects.mts` (fact 7): the table of six cases as
   printed server lines; `examples/4.7/fetch-deadlines.mts` (fact 7): timeout, `abort()`,
   `abort(reason)`, a timeout during the body, `any`. **3.4.6's `fetch` cache options are a
   different layer** (Next.js patches `fetch` on the server): one sentence. What-ifs: `dispatcher`
   (named from the docs; the npm `undici` package is **not installed**: `setGlobalDispatcher`
   is needed for a global change, docs); `EventSource` and `WebSocket` (named, `typeof`
   printed, Part 07); the proxy variables (named, **not run**). Common mistake: `if (!res.ok)`
   forgotten; an unread body; no deadline (undici's own defaults are long: **not
   printed**: say "default timeouts are minutes, not run; set your own"); retrying a
   `TimeoutError` whose request may already have been processed (4.7.12 and 3.7.9's
   idempotency). Trade-off: global `fetch` for a service's own calls; `node:http` when you
   need the socket or the agent; undici itself when you need pools and interceptors
   (named). Performance: connection reuse is counted in 4.7.7 (printed); **no throughput
   claim**. Security: `fetch` follows redirects by default: a user-supplied URL is a
   server-side request forgery risk (Part 08, one sentence). Testing: a real server on port
   0; assert `status`, the error `name` and `cause.code`, never a message with a port.
   Terms: `fetch (undici); Request, Response, Headers` (one row; the timeout and the
   redirect rules are explained inside). Cross-references: 1.7.5, 1.7.6, 3.4.6, 3.7.6,
   4.4.9, 4.7.7, Chapter 4.8 (forward), Part 07 (forward).

9. Names, certificates and connection errors (410). Motivation: before any byte moves, a
   name must become an address and, for `https`, a certificate must be trusted; every
   failure there is a different `code`, and a retry policy is a decision about which codes
   deserve one. Intuition: **a phone call**: look up the number (DNS), confirm who answered
   (the certificate), then talk; "no such number", "no answer", "wrong person" and "hung up
   mid-sentence" are four different faults. Defines **`node:dns` (`lookup` against
   `resolve`)** (`lookup` asks the operating system, reads `/etc/hosts`, and runs on the
   libuv pool (4.2.3): in the run it **finished behind four busy pool threads** at position 2
   or 3 of 5 and first with a pool of 8; `resolve*` asks a DNS server and does not use the
   pool: **from the docs, not run**; `fetch` and `http` call `lookup` for a host name), **TLS
   basics** (an `https` server needs a key and a certificate; a client trusts a
   **certificate authority (CA)** it holds; a self-signed certificate fails with
   `DEPTH_ZERO_SELF_SIGNED_CERT` until its certificate is passed as `ca` or set in
   `NODE_EXTRA_CA_CERTS`; a certificate for another name fails
   `ERR_TLS_CERT_ALTNAME_INVALID`; Part 08 owns the rest) and the **connection error
   codes** (`ECONNREFUSED`, `ECONNRESET`, `ENOTFOUND`, `EPIPE`, `ETIMEDOUT`, `EADDRINUSE`, with
   the printed shapes of both clients). Runs: `examples/4.7/dns-pool.mts` (fact 8, three
   runs, pool 4 and `UV_THREADPOOL_SIZE=8`: the position lines only, **no timing**);
   `examples/4.7/connection-errors.mts` (fact 8): the six shapes, `fetch` and `http.get` side
   by side, printed with `cause` chains and the port replaced; `examples/4.7/tls.mts` (fact
   8; the certificate made by the probe script into a temporary folder): the four outcomes
   and the `TLSv1.3` line; the **retry column** (author's judgement, labelled). What-ifs:
   `autoSelectFamily` (named); `rejectUnauthorized: false` ("never in code that ships:
   Part 08"; **not run**); HTTP/2 (`node:http2`: named, **not run**). Common mistake: reading
   `err.message` instead of `err.code` and `err.cause?.code`; retrying `ECONNRESET` on a
   non-idempotent request; disabling certificate checks to "fix" a CA problem; `ENOTFOUND`
   blamed on DNS when the process ran out of descriptors (docs: it can mean that). Trade-off:
   `lookup` for "behave like other programs", `resolve` when you need the DNS answer
   itself and want to stay off the pool. Performance: a slow lookup queues others on the pool
   (4.2); the position lines are the evidence. Security: certificate checks are the
   only thing that tells you who answered. Testing: generate a certificate per run in a
   temporary folder; assert `code`, not message. Terms: `node:dns lookup against resolve`,
   `TLS; certificate; certificate authority (CA)`, `connection error codes` (three rows; the
   Part plan's "tls and http2 named only" is **widened by one row for TLS**: deviation 4).
   Cross-references: 4.1.4, 4.2.3, 4.7.2, 4.7.7, 4.7.8, 1.7.6, Chapter 4.8 (forward), Part 08
   (forward).

10. The request context across a real server (390). Motivation: 4.6 built a context and
    simulated requests with function calls; a real server hands your code to listeners the
    runtime calls, and 4.6.8's rule ("a listener runs in the context of the code that calls
    `emit`") decides which ones keep the id. Intuition: **the name badge again** (4.6.7): it
    stays on while the visitor walks through rooms, but the intercom in the corridor is
    pinned to whoever pressed the button. Defines nothing in the glossary (4.6's rows);
    **runs the deferral**. Runs: `examples/4.7/context-http.mts` (fact 9): the table: handler
    `A1`, `data` `A1`, **`end` `none`**, after `await sleep` `A1`, after `await fetch` `A1`,
    after `for await` over `req` `A1`, `finish` and `close` `A1`, the server's `'connection'`
    event `none`; two concurrent requests, no mixing, three identical runs; the repair is an
    `await`, or `bindContext` (4.6.11); `examples/4.7/context-enterwith.mts` (fact 9, modes
    default and `--no-async-context-frame`): `enterWith` in a handler on a reused connection:
    the next requests saw `none` by default and `E1` under the flag (**the leak 4.6
    left as "not verified"; the lab still uses `run`**: say why, one sentence);
    `examples/4.7/channels.mts` (fact 9): the six built-in HTTP channel names in the order
    they fired with the message keys, `fetch` firing only the `http.server.*` ones
    (**keeps 4.6.9's "Built-in channels such as the HTTP ones: Chapter 4.7"**; `tracingChannel`
    is named once: stable v26.8.0). What-ifs: `req.signal` and the context (a listener on the
    signal: **not run**); a `Worker` or `child_process` started from a handler does not
    inherit the context (4.6.7, 4.9: one sentence). Common mistake: reading the context in
    `req.on("end")`; `enterWith` in a hook; a module-level `getContext()`; a context
    set from a header the client controls and then used for authorisation (the lab accepts an
    id only if it matches a pattern and **uses it for logs, never for access**: Part 08).
    Trade-off: one `withContext` at the edge; pass the id explicitly across a process
    boundary (a header, a message). Performance: 4.6.10's loop numbers; **no per-request claim**.
    Security: a client-chosen request id is log-injection input: the lab's pattern and length
    cap. Testing: concurrent requests, each asserting its own id; assert after the response
    that nothing leaked (a call outside any request reads `undefined`). Terms: none.
    Cross-references: 4.6.7, 4.6.8, 4.6.9, 4.6.11, 4.7.8, Chapter 4.8 (forward: the logger
    reads it), Chapter 5.6 (forward).

11. Guided lab A: the order HTTP server (390). Files (fact 10): create
    `server/src/http/body.mts`, `server/src/http/http-server.mts`, `server/bin/serve.mts`,
    `server/test/body.test.mts` (4), `server/test/http-server.test.mts` (8); edit
    `acme-orders/package.json` (`dev:server`) and the repository `.gitignore`. Step 1
    `body.mts` printed in full (`HttpError`, `BodySource` and **why a test-sized interface**,
    `readBody` with its two checks, `readJsonBody`). Step 2 `http-server.mts` printed in full
    (the path switch, the edge `withContext`, the error mapping, `listen`), with the
    `// file:` line and imports; the three timeouts passed **explicitly** and why
    `checkIntervalMs` exists (the 30 s pitfall of 4.7.6). Step 3 `serve.mts` and a **demo
    run on port 3661** (`examples/4.7/lab-a-demo.sh`: starts the server with `$!`, `curl`s
    `/health`, a `POST /orders` with `x-request-id: demo-1`, `GET /orders/PO-9`, the export,
    and a body that is not JSON (a 400; the 413 is the tests' case, with a small cap),
    prints the server's stdout line `stored PO-9 for request demo-1`, kills by pid; **port
    free-checked first**). Step 4 the 12 tests, **how they avoid flakiness** (port 0, no
    clock: the slow-head test sets a 20 ms check interval and asserts the status line;
    `{ timeout: 30_000 }`; a real store in `mkdtemp` removed in `finally`; `closeAllConnections`
    before `close`). Step 5 the mutant run (saved `probe-lab-a-mutants.sh`): the five mutants of
    fact 10 and the survivors. Checkpoint: `npm test` **393**, `npm run typecheck` exit 0,
    `node --test server/test/` **87**. Pitfalls: `Content-Length` lying (named); the `await`
    in the handler that the caller never catches (the `.catch` at the edge: 4.8 replaces it); a
    `404` for an unknown order leaking nothing about tenants (**the lab has no tenant check:
    every order is readable by anyone who can reach the port; honest note**); the export
    streams the **raw log**, superseded lines included (deviation 2). Honest notes: no
    authentication, no CORS, no rate limit, no shutdown (Part 08, 4.11); the 500 body has no
    detail and **nothing is logged yet** (4.8). Saved: `probe-lab-a.sh` (the three test
    files twice, `npm test` once, counts printed).

12. Guided lab B: an API client with a deadline, retry and the request id (370). Files
    (fact 10): create `server/src/http/api-client.mts`, `server/test/api-client.test.mts`
    (7). Step 1 `api-client.mts` printed in full: the per-try deadline, `AbortSignal.any`,
    the reply read to its end, the error mapping (network and `>= 500` retryable, `>= 400` a
    `ValidationError`, a caller's abort passed through), `x-request-id` from the context,
    `retry` from `#lib/retry.mts` (**why `#lib`: the core's `index.mts` exports no `retry`;
    deviation 3**). Step 2 the seven tests and **how they avoid flakiness** (a stub server per
    test on port 0; `baseDelayMs: 1`; a never-answering handler; the abort test waits for the
    server's call count, not a clock; `{ timeout: 30_000 }`). Step 3 a short session
    (`examples/4.7/lab-b-demo.mts`, run with `node`): the real order server of Lab A and the
    client: `putOrder`, `getOrder` of a missing ref (undefined), a server answering 503 twice
    (the retry callback prints attempts), and the request id arriving in the server's
    `stored` line. Step 4 mutants (saved `probe-lab-b-mutants.sh`): `AbortSignal.any` removed
    (the abort test waits for the 2 s deadline and fails), a 400 made retryable, the header not
    sent. Checkpoint: `npm test` **400**, typecheck exit 0, `node --test server/test/` **94**;
    the three new files ten times in a row (19 of 19 each, prototype). Honest notes:
    **a retried `POST` is safe only because the store keeps the last order for a ref**
    (idempotent by construction: `Idempotency-Key`, 3.7.9, and Part 07 are the general
    answer); a `TimeoutError` may mean the order was stored (the client cannot tell); the
    attempts and delay are constants of the call, configuration is 4.8; **a deadline is
    per try**, so the longest wait is `attempts × timeoutMs` plus delays. Pitfalls: not
    reading the body; retrying a caller's abort; `new URL(path, baseUrl)` drops a path in
    `baseUrl` (named, not run). Saved: `probe-lab-b.sh`.

13. Common mistakes and debugging clinic (220). Four cases, each: broken code, symptom,
    diagnosis with a real run, fix: (a) **a `clientError` listener that only logs** (a
    request that never ends and a socket that stays open; diagnosis: the docs' sentence
    and `socket.destroyed`; fix: `socket.end("HTTP/1.1 400 Bad Request\r\n\r\n")` or none;
    fact 5); (b) **the response loop that ignores `write()`** (100 MiB held against 0.1; the
    `writableLength` print; fix `drain`; fact 4); (c) **an unread `fetch` body** (three
    connections held, three closed after `cancel()`; fix: read or cancel; fact 6); (d)
    **`headersTimeout: 100` in a test that waits 30 s** (the check interval; fix
    `connectionsCheckingInterval`; fact 5). Optional fifth if words allow: a listener
    that reads the context in `req.on("end")` and prints `none` (fact 9). Every case run
    from saved files in `examples/4.7/` (the 4.6.13 practice: generated `$ grep`/`head`
    excerpts, **no new run, no new folder**). No new terms.

14. Exercises (130). Six, three tiers, each with a check: guided (1: `readBodyLimited(req,
    limit)` for a `Readable` that stops reading after the cap **without** destroying the
    socket (`destroyOnReturn: false`), tested against an oversize and a chunked upload;
    2: `respondJson(res, status, body)` that sets `Content-Length` and refuses a second call),
    independent (3: `fetchJson(url, { timeoutMs, signal })` with the two error shapes
    normalised into one `NetworkError` with a `code` and a `retryable` flag, tested against a
    refused port, a reset socket and a timeout; 4: `streamExport(res, source, signal)` that
    ends cleanly when the client leaves, counting that the source was destroyed), challenge
    (5: a **concurrency limiter** in front of `fetchJson` (a semaphore: `limit` calls at
    once, the rest queued, aborts removing a queued call), tested with a slow server that
    counts the maximum in flight; 6: `drainingServer(server)` that implements the order
    `close()`, `closeIdleConnections()`, a deadline, `closeAllConnections()` and is tested
    with one idle and one held connection: **Chapter 4.11 teaches the full shutdown; this
    exercise is the connection part only**). Solutions in the Answer Key (4.7.16). Files in
    `examples/4.7/exercises/` and `examples/4.7/solutions/` with saved outputs, a
    `run-all.sh` printing six `FAIL`s and six `PASS`es, each check under `timeout 60` with an
    unref'd 30 s timer. Port 0 only; **no ports from the reserved block**.

15. Interview (10) and quiz (9) (290). Questions only (as 4.4.14 to 4.6.15): interview, one
    follow-up each: (1) what does a server do between `accept` and your handler; (2) how do
    you cap a request body and why two checks; (3) what is backpressure on a response and how
    do you know a client left; (4) name the server timeouts and what each protects; (5) why
    does `ECONNRESET` happen on a reused connection and how do you reduce it; (6) what does
    `fetch` resolve on and what must you do with a response; (7) timeout and cancellation in
    `fetch`: which error do you get and when do you retry; (8) `dns.lookup` against
    `dns.resolve` and the pool; (9) where is a request id lost in a Node.js server and how do you
    repair it; (10) how would you design a retry for a `POST` to a payment service. Quiz 9
    (answers in 4.7.16 only): code reading (the status of a `fetch` of a 404, the number of
    connections for N requests on one agent), the status for a declared body over the cap,
    what `res.write()` returning `false` means, a `408`'s handler count for slow headers,
    which of two docs defaults printed, the error name after `AbortSignal.timeout`, the context
    in a `req.on("end")` listener, a version question (`req.signal` v26.1.0 and v26.7.0).
    `::: interview` marks the points interviewers probe.

16. Summary, cheat sheet, answer key (850). Summary paragraph; a one-page cheat sheet as a
    code block (socket and port; the server's two stream objects; the body cap rule; `write()`
    and `drain`; the three timeouts and the interval; keep-alive and the agent; the `fetch`
    rules and the two error shapes; the error-code table; the context across a server;
    what is stable and what is not), further reading with each URL marked fetched or not
    fetched, then the Answer Key: quiz answers with sections, the six exercise solutions
    (**printed in full, as the 4.4 and 4.5 reviews required**; code in files, the key shows
    commands and saved results), interview notes as short paragraphs. Further reading (official
    docs only): `https://nodejs.org/api/http.html`, `https://nodejs.org/api/net.html`,
    `https://nodejs.org/api/dns.html`, `https://nodejs.org/api/https.html`,
    `https://nodejs.org/api/tls.html`, `https://nodejs.org/api/errors.html` (system errors),
    `https://nodejs.org/api/globals.html` (fetch), `https://nodejs.org/api/diagnostics_channel.html`
    (**all fetched 2026-12-21 as the full JSON pages**), `https://nodejs.org/api/http2.html`
    (**fetched, read for the statement only**), `https://nodejs.org/api/webstreams.html`
    (**fetched; 3.7.6 and 4.4 own it**), `https://developer.mozilla.org/en-US/docs/Web/API/
    Fetch_API/Using_fetch` (**fetched** if the writer reads it), `https://fetch.spec.whatwg.org/`
    (**not fetched: the sandbox blocks it**), `https://undici.nodejs.org/` (**not fetched:
    blocked**). Glossary rows are written by each section's session, not here.

## Terms

Owns (matches course/plans/part-04.md section 3.1, rows for 4.7, with the amendments below):
`node:http` server (`createServer`, `IncomingMessage`, `ServerResponse`); `listen`; port 0;
`EADDRINUSE`; socket; `node:net`; keep-alive; `http.Agent`; `keepAliveTimeout`, `headersTimeout`,
`requestTimeout`, `server.closeIdleConnections()`; Node.js `fetch` (undici); `Request`,
`Response`, `Headers`; response body stream; `fetch` timeout with `AbortSignal.timeout`;
`node:dns` (`lookup` versus `resolve`); `node:tls` and `node:http2` (named only);
WebSocket client global (named only).

Term amendments to the Part plan table (taught here and nowhere else in Part 04; recorded in
decisions.md): the Part plan's first row is **split** so the term is defined before it is
used: `socket; node:net` and `listen; port 0; EADDRINUSE` in 4.7.2, `node:http server
(createServer, IncomingMessage, ServerResponse)` in 4.7.3; the timeouts row is **split**:
`server timeouts (headersTimeout, requestTimeout, keepAliveTimeout, connectionsCheckingInterval)`
in 4.7.6 and `keep-alive; http.Agent` (with `closeIdleConnections`, `maxSockets`) in 4.7.7;
`fetch`, `Request`, `Response`, `Headers`, the response body stream and the timeout rule are
**one row** in 4.7.8; **added rows** (the Part plan names none): `request body cap (413)`
(4.7.4), `TLS; certificate; certificate authority (CA)` (4.7.9: the Part plan says "named
only"; one row because the run needs the three words defined, Part 08 deepens) and
`connection error codes (ECONNREFUSED, ECONNRESET, ENOTFOUND, EPIPE, ETIMEDOUT)` (4.7.9); `node:dns
lookup against resolve` is one row; `backpressure (Node stream sense)` (4.4) is **extended
by a sentence in 4.7.5, not edited**. Explained inside rows above, not rows of their own:
`Content-Length` and chunked transfer, `connectionsCheckingInterval`, `408`, `413`,
`clientError`, `Keep-Alive` header, `maxSockets`, `freeSockets`, `redirect` modes,
`AbortSignal.any` (1.7.5's row), `req.signal`, `ECONNRESET`, `UND_ERR_SOCKET`,
`DEPTH_ZERO_SELF_SIGNED_CERT`, `ERR_TLS_CERT_ALTNAME_INVALID`, `NODE_EXTRA_CA_CERTS`,
`diagnostics_channel` HTTP channels (4.6.9's row). Named only, never defined (their owner is
later): routing and middleware (5.1), the error-to-response mapping, structured logging and
configuration (4.8), `cluster` (4.9), profiles and heap snapshots (4.10), graceful shutdown
(4.11), authentication, CORS, SSRF, request smuggling, TLS configuration (Part 08), HTTP/2,
WebSocket, `EventSource`, proxies, undici's API.

Existing glossary rows relied on (grep on 2026-12-21; **re-check before writing**):
`AbortSignal` (`timeout`, `any`) and `cancellation` (1.7.5), `Idempotency-Key` header
(3.7.9), `fetch` cache options (3.4.6: a different layer), `libuv thread pool` (4.2.3),
`event loop phase` (4.1.5), `Node.js stream` (4.4.2), `backpressure (Node stream sense)`,
`highWaterMark`, `pipeline` (4.4), `atomic write` (4.5.5), `file descriptor` (4.5.3: a
socket uses one), `EventEmitter`, `'error'` event rule, `events.once` (4.6), `AsyncLocalStorage`,
`async context / context propagation`, `diagnostics_channel` (4.6.7, 4.6.9), `request
context` and `withEvents` (4.6 lab rows), `AppError` (1.7.2), `retry with exponential
backoff` (1.7.6), `error response (API sense)` (3.7.4). The glossary has **no** row for
`socket`, `keep-alive`, `Agent`, `Content-Length`, `TLS`, `DNS`, `ECONNRESET` (grep on
2026-12-21 found `file descriptor` 4.5.3 and `handle (libuv)` 4.1.4 that mention sockets).

Glossary rows to add (one per owned term, sorted, in the section that defines it): `socket;
node:net` (4.7.2); `listen; port 0; EADDRINUSE` (4.7.2); `node:http server` (4.7.3);
`request body cap (413)` (4.7.4); `server timeouts` (4.7.6); `keep-alive; http.Agent` (4.7.7);
`fetch (undici); Request, Response, Headers` (4.7.8); `node:dns lookup against resolve`,
`TLS; certificate; certificate authority (CA)`, `connection error codes` (4.7.9). **10
rows.** Existing rows touched: none edited.

Cross-references (defined elsewhere, not redefined): microtasks 1.6.2; promises 1.6.4;
`AbortSignal` 1.7.5; retry 1.7.6; `AppError` 1.7.2; `using` 1.7.7; web streams 3.7.6; Route
Handler 3.7; idempotency 3.7.9; Next.js `fetch` 3.4.6; the loop phases 4.1.5; the pool
4.2.3 and the `once` rule 4.2.12; `Buffer` 4.3; streams, `pipeline` and `'drain'` 4.4;
atomic write and `parseArgs` 4.5.5, 4.5.10; `EventEmitter`, `events.once`, `AsyncLocalStorage`,
`bindContext`, `diagnostics_channel` 4.6; the store 4.5.12; `ServerEvents` and `withEvents`
4.6.12; `node:test` 1.1.7. Forward references only (one plain sentence, "Chapter"): 4.8,
4.9, 4.10, 4.11, 5.1, 5.6, Part 07, Part 08, Part 09.

## Lab

Part plan row 4.7 is followed with the deviations below. `acme-orders` after 4.7 (no new
dependency; `package-lock.json` unchanged; nothing under `web/` or `web-next/` changes;
**no earlier file is edited** except `package.json` (one script) and the repository
`.gitignore`; the existing test glob and `tsc -p server` already cover `server/`):

Lab A (4.7.11): creates `server/src/http/body.mts`, `server/src/http/http-server.mts`,
`server/bin/serve.mts`, `server/test/body.test.mts` (4), `server/test/http-server.test.mts`
(8); adds `"dev:server": "node server/bin/serve.mts --dir .dev-orders"` to `package.json`
and `.dev-orders/` to `.gitignore`. Test count after: **393** (381 + 12); `node --test
server/test/` 87.

Lab B (4.7.12): creates `server/src/http/api-client.mts`, `server/test/api-client.test.mts`
(7). Test count after: **400** (prototype: 400 of 400 twice, 13.3 and 12.9 s, `npm run
typecheck` exit 0, `node --test server/test/` 94). **The prototype's files are in the
scratch copy and are not copied into the repo**: the section writers write the lab files
afresh into `acme-orders/server/`, wrap every line to 90 characters (the prototype has ten
longer ones), re-run, and replace any figure that differs.

Must already exist (inspected 2026-12-21; all true): `server/tsconfig.json` including
`src`, `test` and `bin`; `OrderStore`, `openOrderStore` and `LOG_NAME` exported from
`server/src/store/file-store.mts` (`put`, `get`, `size`; **no iteration**: the export route
therefore streams the log file); `withContext`, `getContext` from
`server/src/context/request-context.mts`; `ServerEvents`, `withEvents`, `OrderStored` from
`server/src/events/server-events.mts`; `parseSupplierOrder`, `AppError`, `ValidationError`
and the `SupplierOrder` type exported from `"acme-orders"`; `retry` in
`src/lib/retry.mts` reachable as **`#lib/retry.mts`** (the package's `imports` map; `tsc -p
server`, `tsx` and plain `node --test` all resolved it in the prototype); `@types/node`
26.6.6 (`fetch`, `Response`, `Headers`, `AbortSignal.any` typed; `BodyInit` and
`HeadersInit` are **not** global types there: use `string` and `Record<string, string>`);
the repo's `tsconfig.json` has `erasableSyntaxOnly` (no enums or parameter properties; `<T>`
arrow generics need a trailing comma in `.mts`: use a function declaration, TS7060).

Examples (`examples/4.7/`, none imports `acme-orders`; each with saved `*-output.txt` and
`-output-run1.txt` where a number varies): `net-basics.mts`, `chunks.mts`, `raw-http.mts`,
`messages.mts`, `body-cap.mts` (modes), `body-destroy.mts`, `upload-cap.mts`,
`backpressure.mts` (modes; `env -u NODE_OPTIONS`), `client-leaves.mts`, `timeouts.mts`
(modes), `client-error.mts` (modes), `keepalive.mts`, `fetch-connections.mts` (modes),
`close.mts`, `fetch-basics.mts`, `fetch-redirects.mts`, `fetch-deadlines.mts`,
`dns-pool.mts`, `connection-errors.mts`, `tls.mts` (+ `make-cert.sh`), `context-http.mts`,
`context-enterwith.mts` (default and flag), `channels.mts`, `lab-a-demo.sh`, `lab-b-demo.mts`,
`exercises/`, `solutions/`, and one `probe-*.sh` per section. Ports: **3661 to 3664
reserved; 3661 opened only by `lab-a-demo.sh`**. Every script runs under `timeout`; every
server closes its connections in `finally`.

### Deviations from the Part plan (record in decisions.md)

1. **Sixteen sections, nine core** (nine core, two labs, clinic, exercises, one questions file,
   one answers file); proxies, HTTP/2, WebSocket and `EventSource` named in one sentence
   each; the request-context run is its own section (4.6's deferral).
2. **No `GET /orders` list route; `GET /orders/:ref` instead, and the export streams the
   raw log.** The Part plan lists `GET /orders` and `GET /orders/export` "streaming 4.4".
   The 4.5 store has `get` by ref and no iteration, the 4.4 exporter takes core `Order`
   objects (not `SupplierOrder` rows), and editing the store would break the printed 4.5.12
   blocks. The export route streams `exportLines()`, which `serve.mts` points at the log
   file (`LOG_NAME`) with `createReadStream`: a real streaming response with a real client
   disconnect, and the text says plainly that superseded lines are included. A list route
   waits for a store with a query (Part 06).
3. **`retry` is imported as `#lib/retry.mts`**, not through `"acme-orders"` (its
   `index.mts` exports no `retry` or `sleep`; editing the public API is out of scope).
   4.5 chose not to use `#lib/*` in `server/`; that was a convention, not a limit: the
   package `imports` map resolves it under `tsc -p server`, `tsx` and `node --test`
   (prototype). The lab says so in one sentence.
4. **TLS gets one run and one glossary row** though the Part plan says "named only"; the
   outline lists "TLS basics" and `DEPTH_ZERO_SELF_SIGNED_CERT` is the error a reader will
   meet first. Everything else about TLS (cipher choice, `rejectUnauthorized`, mTLS) stays
   Part 08.
5. **The Part plan's route `POST /orders` answers 201 with the ref and `location`**; the
   orders stored are the 4.5 `SupplierOrder` rows (the core's `Order` class is not built
   from a supplier row here: Part 06 does that with a database).
6. **`/health` is a placeholder** `{ service, status }` (the Part plan: "placeholder");
   Chapter 4.11 owns health and readiness.
7. **Observed-only statements** (not in the docs pages read), each says "observed on
   26.14.0": five sequential `fetch`es used 2 connections and 1 with a 5 ms pause; a cross-
   origin redirect dropped `Authorization` (MDN names the rule; the run is the evidence);
   `fetch` fires no `http.client.*` channel; the `end` listener of a request runs outside the
   request's context while `data` does not; `enterWith` in a handler does not leak to the
   next keep-alive request by default and does under `--no-async-context-frame`; the slow-
   body request reaches the handler before the 408; a `clientError` listener that does not
   close leaves the request hanging (the docs say the listener is responsible: the hang is
   the run); the partial file a capped upload leaves; the position of `lookup` behind a
   busy pool.
8. **Docs against run, reported both ways** (no side picked): `keepAliveTimeout` default
   65000 (option text) and 5000 (property text), run 5000; "without forwarding the request
   to the request listener" (headers case: true; slow body: the handler had been called).
9. **Budget 5,900 words, under the Part plan's 6,400**, answer key 850 (the 4.4 to 4.6
   reviews grew chapters by 500 to 900 words: plan for that).
10. **Test baseline 381, not 368**: 4.6's review added a seventh lab B test. After 4.7:
    **400** (393 after Lab A); `node --test server/test/` **94** (87 after Lab A).

## Decisions taken in this plan (also in course/decisions.md)

- Section list: 16 sections (see table); mapping as 4.1 to 4.6.
- Lab pieces: `body.mts` and `http-server.mts` with `serve.mts` (Lab A, 12 tests), `api-
  client.mts` (Lab B, 7 tests); counts 393 and 400; one script and one `.gitignore` line; no
  earlier source file edited.
- Tests assert statuses, ids, counts, error names and `cause.code`, never a duration or a
  message with a port; every test that can hang carries `{ timeout: 30_000 }`; a test of a
  timeout sets `checkIntervalMs`; every `once` that watches a call is created **before** it
  (4.2.12); servers on port 0, `closeAllConnections()` then `close()` in `finally`.
- `readBody` checks the declared length and the counted bytes; the `413` carries
  `Connection: close`; the request id is accepted only if it matches `^[\w.-]{1,64}$` and is
  used for logs, **never for access**.
- The client reads every reply to its end, puts one `AbortSignal.timeout` on each try,
  joins the caller's signal with `AbortSignal.any`, never retries a caller's abort or a
  4xx, and retries a `POST` only because the store is last-write-wins by ref.
- Memory probes run with `env -u NODE_OPTIONS`; timings are not printed (counts and orders
  are); no claim about latency or throughput (4.9 owns the load run).
- The docs for this chapter are fetched as the full `.json` pages (not summarised): quotes
  can be checked in the saved text; the converter must read `classMethods`, `ctors` and
  `options` lists (the `createServer` defaults are in the `options` entries).
- The TLS certificate is made per run into a temporary folder and never committed.

## Versions

Rows of course/versions.md the `::: version` box uses (4.7.1): Node.js 26.14.0 (with the
2026-12-20 note: v26.15.1 current, pin kept), TypeScript 6.0.3, @types/node 26.6.6, tsx
4.23.15 (`npm test` only). **New values** taken from runs and the docs, to be added by the
4.7.1 writer as a "Runtime facts checked locally (Chapter 4.7, 2026-12-21, Node.js
26.14.0)" block in `course/versions.md`, each with the command that printed it:
`process.versions.undici` **8.12.4** (`node -p process.versions.undici`; `npm view undici
version` 8.14.1 is in the Part plan row, not installed); OpenSSL 3.0.13 (`openssl version`,
the TLS example only; `process.versions.openssl` is the runtime's own: the writer prints
both and says which is which); server defaults `headersTimeout` 60000, `requestTimeout`
300000, `keepAliveTimeout` 5000, `keepAliveTimeoutBuffer` 1000, `timeout` 0,
`connectionsCheckingInterval` 30000, `http.maxHeaderSize` 16384, global agent `keepAlive`
true and `maxFreeSockets` 256 (`probe-defaults.mts`); the docs' contradictory
`keepAliveTimeout` text; `message.signal` added v26.1.0, changed v26.7.0
(`http.json`); `server.keepAliveTimeoutBuffer` v24.6.0 and v22.19.0 (`http.json`); the agent
default change v19.0.0 (`http.json`); `fetch` no longer experimental v21.0.0 and `WebSocket`
no longer experimental v22.4.0 (`globals.json`); built-in proxy support Stability 1.1, added
v24.5.0 and v22.21.0 (`http.json`; **not run**); `diagnostics_channel` HTTP channels Stability
1 (`diagnostics_channel.json`); `writableHighWaterMark` of `ServerResponse` 65536 (run).
No new tool is installed.

Version-sensitive facts to flag with `::: version`: `req.signal` v26.1.0 and v26.7.0 (4.7.5);
the `keepAliveTimeout` default conflict and `keepAliveTimeoutBuffer` v24.6.0 (4.7.6);
`http.Agent` keep-alive by default since v19.0.0 and `server.close()` closing idle connections
since v19.0.0 (4.7.7); `fetch` stable since v21.0.0 and undici 8.12.4 bundled, the docs'
silence on timeouts and redirects (4.7.8); proxy support Stability 1.1 (4.7.8, named); the
`--use-system-ca` hint in the certificate error text (4.7.9: observed); `AsyncLocalStorage`
flag difference for `enterWith` (4.7.10: observed); the built-in HTTP channels Stability 1
(4.7.10).

## Docs

Fetched 2026-12-21 through the egress proxy with `curl` as the **full `.json` pages**
(`https://nodejs.org/docs/latest-v26.x/api/<name>.json`; the HTML pages show "Node.js
v26.15.1"): **not through a summariser**, so quotes are exact; the writers re-fetch and
quote from the page they read, and convert the JSON to text with a small script (a
converter must walk `classMethods`, `ctors`, `events`, `properties` and the `options`
lists under `signatures[].params[].options`; **the plan author's first converter missed the
`createServer` option defaults, which sit in `options` entries**).

- `http.json` (300,032 characters, Stability 2 - Stable): read in the converted text: the
  module introduction, `http.createServer` (History and options: `connectionsCheckingInterval`,
  `headersTimeout`, `highWaterMark`, `httpValidation`, `keepAlive`, `keepAliveTimeout`,
  `keepAliveTimeoutBuffer`, `maxHeaderSize`, `requestTimeout`), `http.globalAgent`,
  `http.maxHeaderSize`, `http.Agent` (all properties, `destroy`, `getName`,
  `keepSocketAlive`, "Response ordering with connection reuse"), `http.Server` (every property
  and method, `clientError`, `connection`, `dropRequest`, `request`, `close`,
  `closeAllConnections`, `closeIdleConnections`, `setTimeout`), `ServerResponse` and
  `IncomingMessage` (`signal`, `aborted`, `complete`, `destroy`, `'close'`), "Built-in proxy
  support". **Not read**: `ClientRequest` event bodies other than the list, `OutgoingMessage`
  methods beyond the list, `http.validateHeaderName`, `websocketMask`, `http.request`
  option text beyond its History.
- `net.json` (189,123, Stability 2): read `net.Server` (`address`, `close`, `listen`
  signatures, events), `net.Socket` heading and properties list, `net.createServer`
  options (`allowHalfOpen`, `pauseOnConnect`), `createConnection`. **Not read**: `BlockList`,
  `SocketAddress`, `autoSelectFamily` bodies.
- `dns.json` (123,232, Stability 2): read the introduction, `dns.lookup`, "Implementation
  considerations", the `resolve*` section statement, `getDefaultResultOrder`. **Not
  read**: each `resolveXxx` record type, `Resolver`.
- `errors.json` (310,039): read the "Common system errors" entries for `EADDRINUSE`,
  `ECONNREFUSED`, `ECONNRESET`, `EPIPE`, `ETIMEDOUT`, `ENOTFOUND` only.
- `globals.json` (172,167): read `fetch`, the "custom dispatcher" and "related classes"
  entries, `Headers`/`Request`/`Response`/`FormData` History, `WebSocket`, `EventSource`.
- `https.json` (38,530) and `tls.json` (196,149): read the `https.Agent` default text,
  `https.createServer`, `headersTimeout`/`requestTimeout` pointers and `tls.connect`
  option names for `ca` and `servername`. **Not read**: cipher, session and PSK text.
- `diagnostics_channel.json` (144,778): re-read the built-in HTTP channel list and its
  Stability 1 mark (4.6 read the rest).
- `http2.json` (358,796) and `webstreams.json` (128,364): fetched; `http2` read for the
  introduction only, **named not taught**; `webstreams` for `ReadableStream` and the
  `fromWeb` pointer only (3.7.6 and 4.4 own it).
- MDN `https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API` is reachable (HTTP 200
  checked); the writer of 4.7.8 reads "Using Fetch" for the redirect and `AbortSignal` text
  and marks the URL fetched or not.
- **Blocked** (HTTP 403 from the egress proxy, checked 2026-12-21): `fetch.spec.whatwg.org`,
  `undici.nodejs.org`, `www.rfc-editor.org`, `docs.libuv.org`, `github.com`, `nextjs.org`.
  The book says "not fetched" for each and states the behaviour it ran, not the spec's text.
- **Not fetched**: `cli.html` (the `--use-env-proxy` flag text: named from `http.json`),
  `stream.html` (4.4), `worker_threads.html` (4.2), `process.html`.

## Notes for section writers

Lessons from reviews/chapter-4.1.md to 4.6.md and the 3.x reviews (all apply) plus this
chapter's rules:

- **Re-run before you print.** Every number in the plan is one session's observation. Run
  each example into a saved file and print what the run printed. If a fact does not
  reproduce, say what the run showed and record it in the progress log. Counts that vary
  (the `'data'` event count, connection counts of `fetch`, the pool position of `lookup`,
  the partial file size, writes before a stall) are **samples**: print one saved run and say
  which numbers vary; **print no port and no `Date`** (replace them with `PORT` and
  `<date>` in the script before saving, not by hand).
- **4.6.3 lesson (review): every prose pointer to a printed command or output ("the run
  printed", "the table below", "the wire text") must be followed by its block.** A quoted
  response, a status line or an error chain in prose is a block with a saved file behind it.
- **`NODE_OPTIONS` first**: `echo "$NODE_OPTIONS"`; memory examples as `env -u NODE_OPTIONS`;
  `timeout 60` on every run. Never `pkill`; bounded waits; no bare `wait`; servers and
  clients start inside the script and are stopped by pid or by closing; **no example may
  hang**: put `Promise.race` against a timer around anything that depends on a peer that
  may never answer, and print which side won.
- **Network hygiene**: bind `127.0.0.1`, port 0; **do not call the internet**; the examples
  must pass with no proxy variables. A script that starts a background server uses `&` and
  `$!` (no `setsid`), checks the port with `curl` first and kills by pid.
- **No unmeasured claims.** No "keep-alive is faster" (print the connection counts), "undici
  is faster", "a cap protects against DoS" (it bounds memory per request; say so), "`fetch`
  retries" (it does not), "the default timeout is X" for undici (not printed: say not run).
  Where the plan says "not run" or "not measured", say so.
- **Docs quotes**: re-read the docs page section for each quote; paraphrase in your own words
  except where a sentence is the point (the `clientError` responsibility, the `408` text, the
  two `keepAliveTimeout` defaults, the `signal` change note). **When a run and the docs differ,
  print both and pick no side** (deviation 8).
- **State a cause as fact only when a saved run shows it**: "`end` ran without the context
  because the parser emits it" **fits**, is not shown; "the second `fetch` opened a new
  connection because the first was not back in the pool yet" is an inference, say "observed;
  cause not shown"; "an unread body holds the connection" is shown only for the two big-body
  cases; do not generalise to small bodies.
- **Do not recommend `pipeline` with a function as its first argument** (4.5 review F-10); use
  `pipeline(readable, ...)`. **Never `Promise.race([once(a, x), once(a, y)])` in a loop**: it
  leaked listeners in the plan author's draft (use `once` with a `signal`, or one listener).
- **`ServerResponse` is not a `Writable`** (4.4.9): `pipeline` accepts it; type-annotate
  parameters as `ServerResponse`, not `Writable`.
- **Do not teach**: routing, middleware and validation libraries (5.1), the logger and the
  error mapping as policy (4.8), `cluster` and child processes (4.9), profiling (4.10),
  shutdown procedure and signals (4.11), authentication, CORS, SSRF, request smuggling and TLS
  configuration (Part 08), idempotency keys and pagination (Part 07), HTTP/2 and WebSocket,
  proxies, undici's own API.
- Pasted blocks equal saved output line for line; the `$ node examples/4.7/x.mts` line is the
  convention; lines that vary are named in the text. Examples do not import `acme-orders`.
  Lab code imports the core only through `"acme-orders"` (and `retry` through `#lib/retry.mts`:
  deviation 3); **lab tests import `../src/...` relatively like the existing server tests**;
  every code block carries a `// file:` line and is byte-identical to the file; **tests carry no
  durations**; every test that can hang carries `{ timeout: 30_000 }`; every `once(...)` or
  `assert.rejects` that watches a call's outcome is attached **before** the call; temporary
  folders removed in `finally`.
- Tests assert statuses, ids, counts, error `name`s, `cause.code`s and listener counts; never
  an exact time and never a message that contains a port.
- `check-refs`: forward references to Chapters 4.8 to 4.11, 5.1, 5.6 and Parts 07 to 09 are
  expected (use "Chapter", not "Section"); the section numbers 4.7.1 to 4.7.16 are written in
  this chapter and resolve; 4.1 to 4.6 are closed: do not edit them (4.6.7's, 4.6.10's and
  4.6.11's "Chapter 4.7" pointers are kept by 4.7.10; 4.6.9's by 4.7.10; 4.4's by 4.7.2, 4.7.3
  and 4.7.5).
- Glossary: update `course/glossary.md` in each section's session, sorted; the rows above. The
  first section writer adds the runtime-facts block to `course/versions.md`; no other section
  edits it.
- Word counts include headings; ceilings are +8% of the section target and the chapter hard
  cap is 7,000 prose words. Wrap prose at 88 columns. Code lines at most 90 characters (shell
  included; **the lab prototype has ten longer lines: wrap them**). At most 25% bullets and
  tables per teaching section; the cheat sheet is a code block.

## Risks

- **`fetch` connection behaviour** (fact 6): the counts (2 against 1 connection) are
  observations of undici 8.12.4; a writer must not give a cause and must run each scenario in
  its own process (state from an earlier scenario pools connections and changes the count:
  the first draft of `fetch1.mts` printed misleading numbers for that reason).
- **Timeouts and the check interval** (fact 5): any test or example with a short
  `headersTimeout` must set `connectionsCheckingInterval`; without it the example waits 30 s.
  A raw-socket client is used so a slow reader is exactly slow; no assertion on elapsed time.
- **A hang is the failure mode of this chapter** (the `clientError` listener, a stalled
  reader, an unread body, a server that never answers): every example has a bounded wait and
  a `timeout`; **a hung example is a stop condition** (CLAUDE.md stop rules).
- **Sampled counts** (facts 1, 4, 6, 8): the 17 `'data'` events, the 60 writes before a stall
  (the kernel's buffer: machine-dependent), the connection counts, the pool positions are
  loopback and kernel samples; the book prints one saved run, says which numbers vary and
  asserts shapes (honour is far smaller than naive; the position is later with a busy
  pool), never an exact figure in a test.
- **Docs conflicts** (fact 5, deviation 8): the writer may find the `keepAliveTimeout` text
  changed on a later docs version (v26.15.1 was read); re-read the page and print what it
  says on the day.
- **TLS example and secrets**: the key is generated into a temporary folder and deleted;
  the saved outputs contain no PEM text; a failed `openssl` is a stop condition (the 4.7.9
  writer reports it and does not fake the output).
- **The lab's honesty about security**: the server has no authentication, no tenant check on
  `GET /orders/:ref`, no CORS and no rate limit; each of the three lab sections says so and
  points at Part 08. The `x-tenant-id` header is a **log field**, not an identity.
- **The export route streams the raw log** (deviation 2); a reader may ask for the list
  route: 4.7.11's honest note answers it.
- **Context across a real server** (fact 9): the `end` listener's `none` and the `enterWith`
  difference under the flag are observations; the writer re-runs both and says "fits" for any
  cause. A later Node.js may change which listeners keep the context: flagged `::: version`.
- **The word budget** (5,900) holds only if 4.7.8 and 4.7.16 do not grow: 4.7.8 carries the
  `fetch` rules, the redirect table and the deadline shapes; 4.7.16 carries six full solutions;
  the trim order above names what goes first.
