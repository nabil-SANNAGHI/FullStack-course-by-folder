// file: examples/5.9/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.9.12): Lab A's list (lab-a-manual-mutants.mjs,
// same order, same ids) and, at its end, six changes to the two files the hybrid door
// now exercises (the exception filter and the bearer guard) and to the service module.
// The rest of this header is Lab A's: the changes the generator of
// mutate.mjs does not make, because they touch a schema limit, a decorator, a pattern
// string, a module option, a constant, or a changed line of the root module. Each has a
// class and one or more exact text edits; an edit whose text is not in the file exactly
// once stops the listing. Usage:
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
// It reads the LIVE tree (acme-orders as committed in Section 5.9.12).
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const S = "api-nest/src/";
const ENVELOPE = `${S}quote/envelope.mts`;
const CLIENT = `${S}quote/quote-client.mts`;
const HANDLER = `${S}quote/quote.handler.mts`;
const DTO = `${S}quote/quote.dto.mts`;
const SERVICE = `${S}quote/quote.service.mts`;
const CONTROLLER = `${S}quote/quotes.controller.mts`;
const RUNNER = `${S}quote/service.mts`;
const MODULES = `${S}quote/quote.modules.mts`;
const AUDIT_HANDLER = `${S}audit/audit.handler.mts`;
const PUBLISHER = `${S}audit/order-audit.publisher.mts`;
const LOG = `${S}audit/audit-log.mts`;
const APP = `${S}app.module.mts`;
const FILTER = `${S}pipeline/app-exception.filter.mts`;
const GUARD = `${S}auth/bearer.guard.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // the envelope
  m(ENVELOPE, "guard removed", ['if (typeof tenant !== "string" || tenant === "") {',
    "if (false as boolean) {"]),
  m(ENVELOPE, "empty tenant accepted", ['if (typeof tenant !== "string" || tenant === "") {',
    'if (typeof tenant !== "string") {']),
  m(ENVELOPE, "tenant not resolved", ["    tenants.resolve(tenant);\n", ""]),
  m(ENVELOPE, "no request context", [
    "return withContext({ requestId, tenantId: tenant }, async () => work(payload));",
    "return work(payload);"]),
  m(ENVELOPE, "context tenant dropped", ["{ requestId, tenantId: tenant }",
    '{ requestId, tenantId: "" }']),
  m(ENVELOPE, "default request id", [': "none";\n  const payload', ': "x";\n  const payload']),
  m(ENVELOPE, "default request id", ['requestId: requestId ?? "none"',
    'requestId: requestId ?? "x"']),
  m(ENVELOPE, "request id dropped", ['requestId: requestId ?? "none"', 'requestId: "none"']),
  m(ENVELOPE, "tenant fixed", ["meta: { tenant: tenants.current(),", 'meta: { tenant: "t-acme",']),
  m(ENVELOPE, "payload dropped", ["const payload = (message as { payload: T }).payload;",
    "const payload = undefined as T;"]),
  m(ENVELOPE, "async dropped", ["export async function open<T, R>(", "export function open<T, R>("]),
  // the client
  m(CLIENT, "deadline dropped", [".pipe(timeout(this.deadlineMs))", ".pipe()"]),
  m(CLIENT, "deadline ignored", [".pipe(timeout(this.deadlineMs))", ".pipe(timeout(60_000))"]),
  m(CLIENT, "code changed", ['error.code === "INVALID_INPUT"', 'error.code === "INVALID"']),
  m(CLIENT, "invalid input message", ['throw new AppError("INVALID_INPUT", error.message);',
    'throw new AppError("INVALID_INPUT", "bad");']),
  m(CLIENT, "timeout name", ['error.name === "TimeoutError"', 'error.name === "Timeout"']),
  m(CLIENT, "refused only", ["/ECONNREFUSED|Connection closed/", "/ECONNREFUSED/"]),
  m(CLIENT, "closed only", ["/ECONNREFUSED|Connection closed/", "/Connection closed/"]),
  m(CLIENT, "not retryable", ['"the quote service did not answer in time", { retryable: true, cause: error });',
    '"the quote service did not answer in time", { cause: error });']),
  m(CLIENT, "not retryable", ['"the quote service is unavailable", { retryable: true, cause: error });',
    '"the quote service is unavailable", { cause: error });']),
  m(CLIENT, "cause dropped", ['"the quote service is unavailable", { retryable: true, cause: error });',
    '"the quote service is unavailable", { retryable: true });']),
  m(CLIENT, "bug hidden", ["      throw error; // a bug", '      throw new AppError("SUPPLIER_UNAVAILABLE", "x"); // a bug']),
  m(CLIENT, "pattern name", ['.send<Quote, typeof message>("quote", message)',
    '.send<Quote, typeof message>("quotes", message)']),
  m(CLIENT, "no envelope", ["const message = seal(this.tenants, getContext()?.requestId, body);",
    "const message = body as never;"]),
  m(CLIENT, "request id dropped", ["getContext()?.requestId, body", "undefined, body"]),
  // the handler
  m(HANDLER, "validation removed", ["if (!parsed.success) {", "if (false as boolean) {"]),
  m(HANDLER, "code changed", ['code: "INVALID_INPUT",\n          message: parsed.error',
    'code: "BAD",\n          message: parsed.error']),
  m(HANDLER, "issue message dropped", ['parsed.error.issues[0]?.message ?? "bad quote"', '"bad quote"']),
  m(HANDLER, "unparsed payload used", ["this.service.price(parsed.data)",
    "this.service.price(payload as QuoteBodyDto)"]),
  m(HANDLER, "range error unmapped", ["if (error instanceof RangeError) {", "if (false as boolean) {"]),
  m(HANDLER, "pattern changed", ['@MessagePattern("ping")', '@MessagePattern("pong")']),
  m(HANDLER, "pattern changed", ['@MessagePattern("quote")', '@MessagePattern("price")']),
  m(HANDLER, "ping answer", ['return "pong";', 'return "ping" as "pong";']),
  // the schema
  m(DTO, "limit", [".min(1).max(100)", ".min(1).max(101)"]),
  m(DTO, "limit", [".min(1).max(100)", ".min(0).max(100)"]),
  m(DTO, "limit", ["quantity: z.number().int().min(0).max(10_000)", "quantity: z.number().int().max(10_000)"]),
  m(DTO, "limit", ["quantity: z.number().int().min(0).max(10_000)", "quantity: z.number().int().min(0).max(10_001)"]),
  m(DTO, "limit", ["quantity: z.number().int().min(0).max(10_000)", "quantity: z.number().min(0).max(10_000)"]),
  m(DTO, "limit", ["unitPriceMinor: z.number().int().min(0).max(100_000_000)", "unitPriceMinor: z.number().int().max(100_000_000)"]),
  m(DTO, "limit", ["unitPriceMinor: z.number().int().min(0).max(100_000_000)", "unitPriceMinor: z.number().int().min(0).max(100_000_001)"]),
  m(DTO, "limit", ["sku: z.string().min(1).max(32)", "sku: z.string().min(0).max(32)"]),
  m(DTO, "limit", ["sku: z.string().min(1).max(32)", "sku: z.string().min(1).max(33)"]),
  // the pricing policy
  m(SERVICE, "policy number", ["amountOffMinor: 500", "amountOffMinor: 0"]),
  m(SERVICE, "policy number", ["minSubtotalMinor: 5_000", "minSubtotalMinor: 7_000"]),
  m(SERVICE, "policy number", ["shippingMinor: 500", "shippingMinor: 600"]),
  m(SERVICE, "policy number", ["freeShippingFromMinor: 10_000", "freeShippingFromMinor: 20_000"]),
  m(SERVICE, "policy number", ["freeShippingFromMinor: 10_000", "freeShippingFromMinor: 10_001"]),
  m(SERVICE, "policy number", ['currency: "EUR",\n  promotions', 'currency: "USD",\n  promotions']),
  // the HTTP edge
  m(CONTROLLER, "status code", ["@HttpCode(HttpStatus.OK)", "@HttpCode(HttpStatus.CREATED)"]),
  m(CONTROLLER, "fallback removed", ['  @All()\n  other(): never {\n    throw new MethodNotAllowed("POST");\n  }\n', ""]),
  m(CONTROLLER, "allow header", ['new MethodNotAllowed("POST")', 'new MethodNotAllowed("GET")']),
  m(CONTROLLER, "schema removed", ["@Body({ schema: quoteBody }) body", "@Body() body"]),
  // the audit publisher and consumer
  m(PUBLISHER, "event name", ['@OnEvent("order.stored")', '@OnEvent("order.saved")']),
  m(PUBLISHER, "pattern name", ['this.client.emit("order.created", message)',
    'this.client.emit("order.made", message)']),
  m(PUBLISHER, "catch rethrows", ['      this.logger.warn("audit event not sent", { ref: event.ref, error });',
    "      throw error;"]),
  m(PUBLISHER, "log message", ['this.logger.warn("audit event not sent",', 'this.logger.warn("audit event lost",']),
  m(PUBLISHER, "seal moved after await", [
    '    const message = seal(this.tenants, getContext()?.requestId, { ref: event.ref });\n    try {\n      await firstValueFrom(this.client.emit("order.created", message));',
    '    try {\n      await Promise.resolve();\n      const message = seal(this.tenants, getContext()?.requestId, { ref: event.ref });\n      await firstValueFrom(this.client.emit("order.created", message));']),
  m(PUBLISHER, "await dropped", ['await firstValueFrom(this.client.emit("order.created", message));',
    'void firstValueFrom(this.client.emit("order.created", message));']),
  m(PUBLISHER, "request id dropped", ["getContext()?.requestId, { ref: event.ref }", "undefined, { ref: event.ref }"]),
  m(PUBLISHER, "payload dropped", ["{ ref: event.ref });\n    try", '{ ref: "" });\n    try']),
  m(AUDIT_HANDLER, "event name", ['@EventPattern("order.created")', '@EventPattern("order.made")']),
  m(AUDIT_HANDLER, "row field", ["tenant: this.tenants.current(),", 'tenant: "t-acme",']),
  m(AUDIT_HANDLER, "row field", ['requestId: getContext()?.requestId ?? "none",', 'requestId: "none",']),
  m(AUDIT_HANDLER, "row field", ["ref: payload.ref,", 'ref: "",']),
  m(AUDIT_HANDLER, "default request id", ['getContext()?.requestId ?? "none"', 'getContext()?.requestId ?? "x"']),
  m(LOG, "wake removed", ["    for (const wake of this.waiters.splice(0)) wake();\n", ""]),
  // the service process and the modules
  m(RUNNER, "port", ["port: options.port ?? 0,", "port: options.port ?? 3748,"]),
  m(RUNNER, "graceful default", ["gracefulShutdown: options.gracefulShutdown ?? false", "gracefulShutdown: options.gracefulShutdown ?? true"]),
  m(RUNNER, "bind address", ['host: "127.0.0.1",\n      port: options.port', 'host: "0.0.0.0",\n      port: options.port']),
  m(MODULES, "client address", ["{ name: AUDIT_CLIENT, ...tcp(options.auditService) },",
    "{ name: AUDIT_CLIENT, ...tcp(options.quoteService) },"]),
  m(MODULES, "client address", ["{ name: QUOTE_CLIENT, ...tcp(options.quoteService) },",
    "{ name: QUOTE_CLIENT, ...tcp(options.auditService) },"]),
  m(MODULES, "default host", ['host: a.host ?? "127.0.0.1"', 'host: a.host ?? "localhost"']),
  m(MODULES, "default deadline", ["options.deadlineMs ?? 2_000", "options.deadlineMs ?? 1"]),
  m(MODULES, "controller removed", ["controllers: [QuotesController],", "controllers: [],"]),
  m(MODULES, "publisher removed", ["        QuoteClient,\n        OrderAuditPublisher,\n", "        QuoteClient,\n"]),
  m(MODULES, "handler removed", ["controllers: [QuoteHandler, AuditHandler],", "controllers: [QuoteHandler],"]),
  m(MODULES, "handler removed", ["controllers: [QuoteHandler, AuditHandler],", "controllers: [AuditHandler],"]),
  m(MODULES, "export removed", ["  exports: [AuditLog],\n", ""]),
  // the changed lines of the root module
  m(APP, "body parser route removed", ['        { path: "quotes", method: RequestMethod.POST },\n', ""]),
  m(APP, "quotes never on", ["...(quotes === undefined ? [] : [QuotesModule.register(quotes)]),", ""]),
  m(APP, "quotes always on", ["...(quotes === undefined ? [] : [QuotesModule.register(quotes)]),", "QuotesModule.register(quotes as never),"]),
  m(APP, "quotes options dropped", ["QuotesModule.register(quotes)]", "QuotesModule.register({ quoteService: { port: 1 }, auditService: { port: 1 } })]"]),
  // Lab B: the two doors of the hybrid app and the service module
  m(FILTER, "tenant label", ['this.tenant.peek() ?? "unresolved"', 'this.tenant.peek() ?? "x"']),
  m(FILTER, "allow header dropped", ['if (exception instanceof MethodNotAllowed) response.set("allow", exception.allow);',
    ""]),
  m(GUARD, "scheme", ['const PREFIX = "Bearer ";', 'const PREFIX = "bearer ";']),
  m(GUARD, "public route closed", ["this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)",
    "false as boolean"]),
  m(MODULES, "provider removed", ["providers: [TenantContext, QuoteService, AuditLog],",
    "providers: [TenantContext, QuoteService],"]),
  m(MODULES, "provider removed", ["providers: [TenantContext, QuoteService, AuditLog],",
    "providers: [QuoteService, AuditLog],"]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

// Syntax check: stripTypeScriptTypes parses the file and throws on a syntax error. A
// mutant that parses but does not compile is caught by the build step of
// probe-lab-b-mutants.sh.
function parses(file, text) {
  try {
    stripTypeScriptTypes(text);
    return true;
  } catch {
    return false;
  }
}

const [mode, root, target, idText] = process.argv.slice(2);
function change(mutant, text) {
  return mutant.edits.reduce((out, [from, to]) => {
    const first = out.indexOf(from);
    if (first < 0 || out.indexOf(from, first + 1) >= 0) {
      throw new Error(`mutant ${mutant.id}: "${from.trim()}" is not there exactly once`);
    }
    return out.slice(0, first) + to + out.slice(first + from.length);
  }, text);
}
const lineOf = (mutant, text) =>
  text.slice(0, text.indexOf(mutant.edits[0][0])).split("\n").length;
if (mode === "list") {
  for (const mutant of MUTANTS) {
    const text = readFileSync(join(root, mutant.file), "utf8");
    change(mutant, text); // validates every edit
    const [from, to] = mutant.edits[0];
    const cut = (s) => (s.length > 60 ? `${s.trim().slice(0, 57).split("\n")[0]}...` : s.trim());
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: cut(from), to: to.trim() === "" ? "(deleted)" : cut(to),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  const text = change(mutant, readFileSync(join(root, mutant.file), "utf8"));
  if (!parses(mutant.file, text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
