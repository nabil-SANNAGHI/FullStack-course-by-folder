#!/usr/bin/env python3
"""Hand-written mutants of the Chapter 5.9 lab prototype (a FORECAST for the lab's mutation
run, not the lab's run). Usage: python3 mutants.py <copy folder T> (made by mutants.sh).
Each mutant edits ONE file of the copy, rebuilds api-nest without type checks, runs the
test files named and records killed / survived / hung / not applied; the file is restored.
One at a time, serial, each run under timeout."""
import os, re, shutil, subprocess, sys, time

T = sys.argv[1]
Q = "api-nest/src/quote/"
A = "api-nest/src/audit/"
MUTANTS = [
 # id, file, old, new, test files
 ("e-tenant-check-dropped", Q+"envelope.mts", 'if (typeof tenant !== "string" || tenant === "") {', "if (false as boolean) {", ["quote-handler", "quote-service"]),
 ("e-empty-tenant-ok", Q+"envelope.mts", 'if (typeof tenant !== "string" || tenant === "") {', 'if (typeof tenant !== "string") {', ["quote-handler"]),
 ("e-tenant-not-resolved", Q+"envelope.mts", "    tenants.resolve(tenant);\n", "", ["quote-handler", "quote-service", "audit"]),
 ("e-no-request-context", Q+"envelope.mts", "return withContext({ requestId, tenantId: tenant }, async () => work(payload));", "return work(payload);", ["quote-handler", "quote-api"]),
 ("e-request-id-default", Q+"envelope.mts", ': "none";\n  const payload', ': "x";\n  const payload', ["quote-client", "audit"]),
 ("e-seal-fixed-tenant", Q+"envelope.mts", "meta: { tenant: tenants.current(),", 'meta: { tenant: "t-acme",', ["quote-client", "audit"]),
 ("e-seal-request-id-dropped", Q+"envelope.mts", 'requestId: requestId ?? "none" }', 'requestId: "none" }', ["quote-api", "audit"]),
 ("e-open-sync", Q+"envelope.mts", "export async function open<T, R>(", "export function open<T, R>(", ["quote-handler"]),
 ("c-timeout-dropped", Q+"quote-client.mts", ".pipe(timeout(this.deadlineMs))", "", ["quote-client", "quote-api"]),
 ("c-deadline-ignored", Q+"quote-client.mts", ".pipe(timeout(this.deadlineMs))", ".pipe(timeout(60_000))", ["quote-client", "quote-api"]),
 ("c-invalid-input-code", Q+"quote-client.mts", 'error.code === "INVALID_INPUT"', 'error.code === "INVALID"', ["quote-client"]),
 ("c-timeout-name", Q+"quote-client.mts", 'error.name === "TimeoutError"', 'error.name === "Timeout"', ["quote-client", "quote-api"]),
 ("c-refused-regex", Q+"quote-client.mts", "/ECONNREFUSED|Connection closed/", "/ECONNREFUSED/", ["quote-client"]),
 ("c-timeout-not-retryable", Q+"quote-client.mts", '{ retryable: true, cause: error });\n      }\n      if (error instanceof Error && /ECONN', '{ cause: error });\n      }\n      if (error instanceof Error && /ECONN', ["quote-client"]),
 ("c-outage-not-retryable", Q+"quote-client.mts", '"the quote service is unavailable",\n          { retryable: true, cause: error });', '"the quote service is unavailable",\n          { cause: error });', ["quote-client"]),
 ("c-bug-hidden-as-outage", Q+"quote-client.mts", "      throw error; // a bug", '      throw new AppError("SUPPLIER_UNAVAILABLE", "x"); // a bug', ["quote-client"]),
 ("c-pattern-name", Q+"quote-client.mts", '.send<Quote, typeof message>("quote", message)', '.send<Quote, typeof message>("quotes", message)', ["quote-client", "quote-api"]),
 ("c-no-envelope", Q+"quote-client.mts", "const message = seal(this.tenants, getContext()?.requestId, body);", "const message = body as never;", ["quote-client", "quote-api"]),
 ("h-safeparse-dropped", Q+"quote.handler.mts", "if (!parsed.success) {", "if (false as boolean) {", ["quote-handler", "quote-service"]),
 ("h-code-changed", Q+"quote.handler.mts", 'code: "INVALID_INPUT", message: parsed.error', 'code: "BAD", message: parsed.error', ["quote-handler", "quote-service"]),
 ("h-ping-name", Q+"quote.handler.mts", '@MessagePattern("ping")', '@MessagePattern("pong")', ["quote-service"]),
 ("h-quote-pattern", Q+"quote.handler.mts", '@MessagePattern("quote")', '@MessagePattern("price")', ["quote-service", "quote-api"]),
 ("d-lines-max-101", Q+"quote.dto.mts", ".min(1).max(100)", ".min(1).max(101)", ["quote-api"]),
 ("d-lines-min-0", Q+"quote.dto.mts", ".min(1).max(100)", ".min(0).max(100)", ["quote-api", "quote-handler"]),
 ("d-quantity-negative", Q+"quote.dto.mts", "quantity: z.number().int().min(0)", "quantity: z.number().int()", ["quote-api"]),
 ("s-policy-promo-off", Q+"quote.service.mts", "amountOffMinor: 500", "amountOffMinor: 0", ["quote-handler"]),
 ("s-shipping-fee", Q+"quote.service.mts", "shippingMinor: 500", "shippingMinor: 600", ["quote-handler"]),
 ("k-http-code-201", Q+"quotes.controller.mts", "@HttpCode(HttpStatus.OK)", "@HttpCode(HttpStatus.CREATED)", ["quote-api"]),
 ("k-no-405", Q+"quotes.controller.mts", '  @All()\n  other(): never {\n    throw new MethodNotAllowed("POST");\n  }\n', "", ["quote-api"]),
 ("k-allow-header", Q+"quotes.controller.mts", 'new MethodNotAllowed("POST")', 'new MethodNotAllowed("GET")', ["quote-api"]),
 ("p-event-name", A+"order-audit.publisher.mts", '@OnEvent("order.stored")', '@OnEvent("order.saved")', ["audit"]),
 ("p-emit-pattern", A+"order-audit.publisher.mts", 'this.client.emit("order.created", message)', 'this.client.emit("order.made", message)', ["audit"]),
 ("p-catch-dropped", A+"order-audit.publisher.mts", '    } catch (error) {\n      this.logger.warn("audit event not sent", { ref: event.ref, error });\n    }', '    } catch (error) {\n      throw error;\n    }', ["audit"]),
 ("p-seal-after-await", A+"order-audit.publisher.mts", '    const message = seal(this.tenants, getContext()?.requestId, { ref: event.ref });\n    try {\n      await firstValueFrom(this.client.emit("order.created", message));', '    try {\n      await Promise.resolve();\n      const message = seal(this.tenants, getContext()?.requestId, { ref: event.ref });\n      await firstValueFrom(this.client.emit("order.created", message));', ["audit"]),
 ("p-not-awaited", A+"order-audit.publisher.mts", 'await firstValueFrom(this.client.emit("order.created", message));', 'void firstValueFrom(this.client.emit("order.created", message));', ["audit"]),
 ("u-handler-event-name", A+"audit.handler.mts", '@EventPattern("order.created")', '@EventPattern("order.made")', ["audit", "quote-service"]),
 ("u-row-tenant-fixed", A+"audit.handler.mts", "tenant: this.tenants.current(),", 'tenant: "t-acme",', ["audit", "quote-service"]),
 ("u-row-request-id", A+"audit.handler.mts", 'requestId: context?.requestId ?? "none",', 'requestId: "none",', ["audit", "quote-service"]),
 ("u-ref-dropped", A+"audit.handler.mts", "ref: payload.ref,", 'ref: "",', ["audit", "quote-service"]),
 ("l-until-no-wake", A+"audit-log.mts", "    for (const w of this.waiters.splice(0)) w();\n", "", ["audit", "quote-service"]),
 ("v-port-fixed", Q+"service.mts", "port: options.port ?? 0,", "port: options.port ?? 3745,", ["quote-service"]),
 ("v-graceful-default", Q+"service.mts", "gracefulShutdown: options.gracefulShutdown ?? false", "gracefulShutdown: options.gracefulShutdown ?? true", ["quote-api"]),
 ("m-quotes-body-parser", "api-nest/src/app.module.mts", '        { path: "quotes", method: RequestMethod.POST },\n', "", ["quote-api"]),
 ("m-quotes-not-imported", "api-nest/src/app.module.mts", "...(quotes === undefined ? [] : [QuotesModule.register(quotes)]),", "", ["quote-api", "audit"]),
 ("m-audit-client-port", Q+"quote.modules.mts", "{ name: AUDIT_CLIENT, ...tcp(options.auditService) },", "{ name: AUDIT_CLIENT, ...tcp(options.quoteService) },", ["audit"]),
 ("m-default-deadline", Q+"quote.modules.mts", "options.deadlineMs ?? 2_000", "options.deadlineMs ?? 1", ["quote-api"]),
]
def sh(cmd, timeout):
    try:
        r = subprocess.run(cmd, cwd=T, shell=True, capture_output=True, text=True, timeout=timeout)
        return r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired:
        return 124, "timeout"
rows = []
for m in MUTANTS:
    mid, path, old, new, tests = m[:5]
    extra = m[5:]
    full = os.path.join(T, path)
    original = open(full).read()
    saved = {path: original}
    if old not in original:
        rows.append((mid, path, "not applied", "pattern not found")); continue
    mutated = original.replace(old, new, 1)
    open(full, "w").write(mutated)
    if extra:
        p2 = os.path.join(T, extra[0]); saved[extra[0]] = open(p2).read()
        if extra[1] not in saved[extra[0]]:
            for k, v in saved.items(): open(os.path.join(T, k), "w").write(v)
            rows.append((mid, path, "not applied", "second pattern not found")); continue
        open(p2, "w").write(saved[extra[0]].replace(extra[1], extra[2], 1))
    code, out = sh("rm -rf api-nest/dist && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck", 120)
    if code != 0:
        verdict = "skipped (does not build)"
    else:
        files = " ".join(f"api-nest/dist/api-nest/test/{t}.test.mjs" for t in tests)
        code, out = sh(f"timeout -k 3 60 node --test --test-timeout=15000 {files}", 80)
        failed = re.search(r"^ℹ fail (\d+)", out, re.M)
        if code == 124 or "timeout" == out: verdict = "hung"
        elif failed and int(failed.group(1)) > 0: verdict = "killed"
        elif code == 0: verdict = "survived"
        else: verdict = "killed (exit %d)" % code
    for k, v in saved.items(): open(os.path.join(T, k), "w").write(v)
    rows.append((mid, path, verdict, ""))
    print(f"{mid:34} {verdict}", flush=True)
killed = sum(1 for r in rows if r[2].startswith("killed"))
survived = [r for r in rows if r[2] == "survived"]
hung = [r for r in rows if r[2] == "hung"]
skipped = [r for r in rows if r[2].startswith(("skipped", "not applied"))]
print(f"\nmutants {len(rows)}: killed {killed}, survived {len(survived)}, hung {len(hung)}, not run {len(skipped)}")
for r in survived: print("SURVIVED", r[0], r[1])
for r in hung: print("HUNG", r[0], r[1])
for r in skipped: print("NOT RUN", r[0], r[2], r[3])
