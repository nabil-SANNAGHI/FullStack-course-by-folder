// file: examples/5.3/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.3.14): semantic changes
// the generator of ../mutate.mjs does not invent (a token, a decorator, a scope, an
// `exports` entry, a hook call, a provider list). Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.3/solutions";
const TOKENS = `${S}/ex-tokens/tokens.mts`;
const NOTIFY = `${S}/ex-notify/notify.mts`;
const CLOCK = `${S}/ex-clock/clock.mts`;
const SCOPES = `${S}/ex-scopes/scopes.mts`;
const HOOKS = `${S}/ex-hooks/hooks.mts`;
const CYCLE = `${S}/ex-cycle/cycle.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(TOKENS, "token", ["@Inject(MAILER) mailer: Mailer", "mailer: Mailer"]),
  m(TOKENS, "decorator", ["@Injectable()\nexport class Notifier", "export class Notifier"]),
  m(TOKENS, "token", ["constructor(@Inject(MAILER) mailer", "constructor(@Inject(\"MAILER\") mailer"]),
  m(TOKENS, "provider", ["{ provide: MAILER, useValue: mailer }, Notifier", "Notifier"]),
  m(TOKENS, "prediction", ["ByClass: \"Clock\"", "ByClass: \"Object\""]),
  m(TOKENS, "prediction", ["ByInterface: \"Object\"", "ByInterface: \"Mailer\""]),
  m(TOKENS, "prediction", ["Bare: \"none\"", "Bare: \"Clock\""]),
  m(TOKENS, "prediction", ["failsToBoot: [\"InterfaceApp\"]", "failsToBoot: [\"BareApp\"]"]),
  m(TOKENS, "prediction", ["failsToBoot: [\"InterfaceApp\"]", "failsToBoot: [\"InterfaceApp\", \"BareApp\"]"]),
  m(NOTIFY, "exports", ["providers: [NotificationService], exports: [NotificationService]", "providers: [NotificationService]"]),
  m(NOTIFY, "exports", ["exports: [NotificationService] })\nexport class NotificationModule", "exports: [] })\nexport class NotificationModule"]),
  m(NOTIFY, "override", [".overrideProvider(NotificationService)\n    .useValue({ send: () => \"fake\" })\n", ""]),
  m(NOTIFY, "override", [".useValue({ send: () => \"fake\" })", ".useValue({ send: () => \"other\" })"]),
  m(NOTIFY, "target", [".overrideProvider(NotificationService)", ".overrideProvider(ReportService)"]),
  m(NOTIFY, "close", ["    await moduleRef.close();\n", ""]),
  m(NOTIFY, "imports", ["imports: [NotificationModule], providers: [ReportService]", "providers: [ReportService]"]),
  m(CLOCK, "global-name", [".setClassMethodName(\"forRoot\")", ""]),
  m(CLOCK, "name", [".setClassMethodName(\"forRoot\")", ".setClassMethodName(\"register\")"]),
  m(CLOCK, "exports", ["providers: [ClockService], exports: [ClockService]", "providers: [ClockService]"]),
  m(CLOCK, "providers", ["@Module({ providers: [ClockService], exports: [ClockService] })", "@Module({ exports: [ClockService] })"]),
  m(CLOCK, "token", ["@Inject(MODULE_OPTIONS_TOKEN) options", "@Inject(\"OPTIONS\") options"]),
  m(CLOCK, "default", ["this.options.fixed ?? new Date().toISOString()", "this.options.fixed ?? \"\""]),
  m(CLOCK, "override", ["this.options.fixed ?? new Date().toISOString()", "new Date().toISOString()"]),
  m(CLOCK, "async", ["forRootAsync({ useFactory: async () => ({ fixed: \"2027-02-02\" }) })", "forRoot({ fixed: \"2027-02-02\" })"]),
  m(CLOCK, "builder", ["extends ConfigurableModuleClass", ""]),
  m(SCOPES, "scope", ["@Injectable({ scope })", "@Injectable()"]),
  m(SCOPES, "close", ["    await app.close();\n", ""]),
  m(SCOPES, "host", ["app.listen(0, \"127.0.0.1\")", "app.listen(0)"]),
  m(SCOPES, "path", ["/items`", "/item`"]),
  m(SCOPES, "read", ["await (await fetch(`http://127.0.0.1:${port}/items`)).text();", "await fetch(`http://127.0.0.1:${port}/items`);"]),
  m(SCOPES, "controller", ["made.controller += 1;", ""]),
  m(SCOPES, "provider", ["made.provider += 1;", ""]),
  m(SCOPES, "count", ["i < requests", "i < 5"]),
  m(HOOKS, "plan", ["  plan.fail = fail;\n", ""]),
  m(HOOKS, "clear", ["  ran.clear();\n  const moduleRef", "  const moduleRef"]),
  m(HOOKS, "clear", ["  ran.clear();\n  await moduleRef.close();", "  await moduleRef.close();"]),
  m(HOOKS, "sort", ["const init = [...ran].sort();", "const init = [...ran];"]),
  m(HOOKS, "sort", ["close: [...ran].sort()", "close: [...ran]"]),
  m(HOOKS, "providers", ["providers: [Good, Bad]", "providers: [Good]"]),
  m(HOOKS, "init", ["    await moduleRef.init();\n", "    void moduleRef;\n"]),
  m(HOOKS, "close", ["  await moduleRef.close();\n  return", "  return"]),
  m(HOOKS, "rejected", ["    rejected = true;", "    rejected = false;"]),
  m(CYCLE, "ref", ["@Inject(forwardRef(() => InvoicesF)) invoices", "@Inject(\"INVOICES\") invoices"]),
  m(CYCLE, "ref", ["@Inject(forwardRef(() => OrdersF)) orders", "@Inject(\"ORDERS\") orders"]),
  m(CYCLE, "provider", ["providers: [Ledger, OrdersX, InvoicesX]", "providers: [OrdersX, InvoicesX]"]),
  m(CYCLE, "provider", ["providers: [OrdersF, InvoicesF]", "providers: [OrdersF]"]),
  m(CYCLE, "root", ["  root: ExtractedApp,", "  root: ForwardApp,"]),
  m(CYCLE, "root", ["  root: ForwardApp,", "  root: ExtractedApp,"]),
  m(CYCLE, "shared", ["    return this.ledger.total();", "    return 0;"]),
  m(CYCLE, "variant", ["  orders: OrdersX,", "  orders: OrdersF,"]),
].map((x, i) => ({ id: i + 1, ...x }));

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
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: from.trim(), to: to.trim() === "" ? "(deleted)" : to.trim(),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  writeFileSync(join(target, mutant.file),
    change(mutant, readFileSync(join(root, mutant.file), "utf8")));
  console.log("ok");
}
