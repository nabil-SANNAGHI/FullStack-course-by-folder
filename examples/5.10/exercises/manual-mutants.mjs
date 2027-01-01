// file: examples/5.10/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.10.14): semantic changes
// the generator of ../mutate.mjs does not invent (a moved check, a loose comparison, a
// shared array, a swapped order). Each has a class and one or more exact text edits; an
// edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.10/solutions";
const SPL = `${S}/ex-split/split.mts`;
const RDY = `${S}/ex-ready/readiness.mts`;
const HOK = `${S}/ex-hooks/hooks.mts`;
const NEU = `${S}/ex-neutral/filter.mts`;
const PRO = `${S}/ex-profile/profile.mts`;
const PER = `${S}/ex-peer/peers.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });

const MUTANTS = [
  m(SPL, "context", ["strings.at(-1), stack: strings.at(-2)", "strings.at(0), stack: strings.at(-1)"]),
  m(SPL, "context", ["strings.at(-1), stack: strings.at(-2)", "strings.at(-1), stack: strings.at(0)"]),
  m(SPL, "context", ["return { context: only, stack: undefined, values };", "return { context: only, stack: only, values };"]),
  m(SPL, "stack", ["const STACK = /\\n\\s+at /;", "const STACK = /\\n\\s*at /;"]),
  m(SPL, "stack", ["const STACK = /\\n\\s+at /;", "const STACK = /\\s+at /;"]),
  m(SPL, "stack", ["const STACK = /\\n\\s+at /;", "const STACK = /\\n\\s+at/;"]),
  m(SPL, "stack", ["only !== undefined && STACK.test(only)", "only !== undefined && only.includes(\"at \")"]),
  m(SPL, "stack", ["only !== undefined && STACK.test(only)", "only !== undefined && only.startsWith(\"Error\")"]),
  m(SPL, "values", ["params.filter((p) => typeof p !== \"string\")", "params.filter((p) => typeof p === \"object\")"]),
  m(SPL, "values", ["params.filter((p) => typeof p !== \"string\")", "params.filter((p) => typeof p === \"object\" && p !== null)"]),
  m(SPL, "values", ["params.filter((p) => typeof p !== \"string\")", "params.filter((p) => p !== undefined && typeof p !== \"string\")"]),
  m(SPL, "values", ["return { context: strings.at(-1), stack: strings.at(-2), values };", "return { context: strings.at(-1), stack: strings.at(-2), values: values.reverse() };"]),
  m(SPL, "values", ["const values = params.filter((p) => typeof p !== \"string\");", "const values = params.filter((p) => typeof p !== \"string\");\n  params = [];"]),
  m(SPL, "count", ["strings.length >= 2", "strings.length >= 3"]),
  m(SPL, "count", ["strings.length >= 2", "strings.length > 2"]),
  m(SPL, "mutate", ["const strings = params.filter((p): p is string => typeof p === \"string\");", "const strings = (params as unknown[]).filter((p): p is string => typeof p === \"string\");\n  (params as unknown[]).length = 0;"]),
  m(RDY, "copy", ["reasons: [...reasons], status", "reasons, status"]),
  m(RDY, "state", ["{ [key]: { state, status: \"up\" } }", "{ [key]: { status: \"up\" } }"]),
  m(RDY, "state", ["{ [key]: { state, reasons: [...reasons], status: \"down\" } }", "{ [key]: { reasons: [...reasons], status: \"down\" } }"]),
  m(RDY, "key", ["{ [key]: { state, status: \"up\" } }", "{ readiness: { state, status: \"up\" } }"]),
  m(RDY, "key", ["{ [key]: { state, reasons: [...reasons], status: \"down\" } }", "{ readiness: { state, reasons: [...reasons], status: \"down\" } }"]),
  m(RDY, "up", ["reasons.length === 0", "state === \"ready\""]),
  m(RDY, "up", ["reasons.length === 0", "reasons.length < 2"]),
  m(RDY, "split", ["detail[\"status\"] === \"up\" ? info : error", "detail[\"status\"] === \"down\" ? error : info"]),
  m(RDY, "split", ["detail[\"status\"] === \"up\" ? info : error", "detail[\"status\"] === \"up\" ? info : info"]),
  m(RDY, "split", ["(detail[\"status\"] === \"up\" ? info : error)[key] = detail;", "info[key] = detail;\n      if (detail[\"status\"] !== \"up\") error[key] = detail;"]),
  m(RDY, "body", ["const down = Object.keys(error).length > 0;", "const down = Object.keys(error).length > 1;"]),
  m(RDY, "body", ["body: { status: down ? \"error\" : \"ok\", info, error },", "body: { status: down ? \"error\" : \"ok\", info: error, error: info },"]),
  m(RDY, "body", ["code: down ? 503 : 200,", "code: 503,"]),
  m(RDY, "body", ["code: down ? 503 : 200,", "code: 200,"]),
  m(RDY, "body", ["const down = Object.keys(error).length > 0;", "const down = indicators.length > 0 && Object.keys(info).length === 0;"]),
  m(HOK, "order", ["    \"onModuleDestroy\",\n    `beforeApplicationShutdown ${signal}`,\n", "    `beforeApplicationShutdown ${signal}`,\n    \"onModuleDestroy\",\n"]),
  m(HOK, "order", ["    ...(inFlight ? [\"handler finishing\"] : []),\n    `onApplicationShutdown ${signal}`,\n", "    `onApplicationShutdown ${signal}`,\n    ...(inFlight ? [\"handler finishing\"] : []),\n"]),
  m(HOK, "order", ["    `beforeApplicationShutdown ${signal}`,\n    ...(inFlight ? [\"handler finishing\"] : []),\n", "    ...(inFlight ? [\"handler finishing\"] : []),\n    `beforeApplicationShutdown ${signal}`,\n"]),
  m(HOK, "signal", ["`beforeApplicationShutdown ${signal}`", "`beforeApplicationShutdown ${trigger}`"]),
  m(HOK, "signal", ["`onApplicationShutdown ${signal}`", "`onApplicationShutdown ${trigger}`"]),
  m(HOK, "signal", ["trigger === \"close\" ? \"undefined\" : trigger", "trigger === \"close\" ? \"\" : trigger"]),
  m(HOK, "signal", ["trigger === \"close\" ? \"undefined\" : trigger", "trigger === \"SIGINT\" ? \"SIGTERM\" : trigger"]),
  m(HOK, "flight", ["inFlight ? [\"handler finishing\"] : []", "[\"handler finishing\"]"]),
  m(HOK, "owners", ["const listeners = (owners.hooks ? 1 : 0) + (owners.coordinator ? 1 : 0);", "const listeners = owners.hooks ? 1 : owners.coordinator ? 1 : 0;"]),
  m(HOK, "owners", ["const listeners = (owners.hooks ? 1 : 0) + (owners.coordinator ? 1 : 0);", "const listeners = (owners.hooks ? 1 : 0) + (owners.coordinator ? 2 : 0);"]),
  m(HOK, "owners", ["race: listeners > 1", "race: listeners > 0"]),
  m(HOK, "owners", ["race: listeners > 1", "race: owners.hooks"]),
  m(NEU, "order", ["  adapter.setHeader(response, \"x-by\", \"neutral\");\n  adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);\n", "  adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);\n  adapter.setHeader(response, \"x-by\", \"neutral\");\n"]),
  m(NEU, "once", ["adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);", "adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);\n  adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);"]),
  m(NEU, "once", ["const status = failure.getStatus();", "const status = failure.getStatus();\n  void failure.getStatus();"]),
  m(NEU, "once", ["adapter.setHeader(response, \"x-by\", \"neutral\");", "adapter.setHeader(response, \"x-by\", \"neutral\");\n  adapter.setHeader(response, \"x-by\", \"neutral\");"]),
  m(NEU, "touch", ["const status = failure.getStatus();", "const status = failure.getStatus();\n  void (response as { status?: unknown }).status;"]),
  m(NEU, "touch", ["adapter.reply(response, { error", "adapter.reply({ ...(response as object) }, { error"]),
  m(NEU, "body", ["code: `HTTP_${status}`", "code: `HTTP_${status}`, status"]),
  m(NEU, "body", ["{ error: { code: `HTTP_${status}` } }", "{ code: `HTTP_${status}` }"]),
  m(NEU, "body", ["code: `HTTP_${status}`", "code: \"CUT\""]),
  m(NEU, "header", ["\"x-by\", \"neutral\"", "\"X-By\", \"neutral\""]),
  m(NEU, "header", ["\"x-by\", \"neutral\"", "\"x-by\", \"express-form\""]),
  m(NEU, "status", ["{ error: { code: `HTTP_${status}` } }, status);", "{ error: { code: `HTTP_${status}` } });"]),
  m(NEU, "status", ["{ error: { code: `HTTP_${status}` } }, status);", "{ error: { code: `HTTP_${status}` } }, 500);"]),
  m(PRO, "regexp", ["(?:@[^/]+\\/)?", "(?:@[^/]+\\/)??"]),
  m(PRO, "regexp", ["/node_modules\\/((?:@[^/]+\\/)?[^/]+)\\//", "/node_modules\\/([^/]+)\\//"]),
  m(PRO, "regexp", ["/node_modules\\/((?:@[^/]+\\/)?[^/]+)\\//", "/node_modules\\/((?:@[^/]+\\/)?[^/]+)/"]),
  m(PRO, "regexp", ["/node_modules\\/((?:@[^/]+\\/)?[^/]+)\\//", "/node_modules((?:\\/@[^/]+)?\\/[^/]+)\\//"]),
  m(PRO, "regexp", ["/node_modules\\/((?:@[^/]+\\/)?[^/]+)\\//", "/node_modules\\/((?:@[^/]+\\/)?[^/]+)\\//g"]),
  m(PRO, "order", ["if (match !== null) return match[1] as string;\n  if (url.startsWith(\"node:\")) return \"node internals\";\n", "if (url.startsWith(\"node:\")) return \"node internals\";\n  if (match !== null) return match[1] as string;\n"]),
  m(PRO, "order", ["  if (match !== null) return match[1] as string;\n  if (url.startsWith(\"node:\")) return \"node internals\";\n  return url === \"\" ? \"(native, gc, idle)\" : \"this program\";", "  if (url.startsWith(\"node:\")) return \"node internals\";\n  if (url === \"\") return \"(native, gc, idle)\";\n  return match !== null ? (match[1] as string) : \"this program\";"]),
  m(PRO, "bucket", ["url.startsWith(\"node:\")", "url.includes(\"node:\")"]),
  m(PRO, "bucket", ["url.startsWith(\"node:\")", "url.startsWith(\"node\")"]),
  m(PRO, "bucket", ["url === \"\" ? \"(native, gc, idle)\" : \"this program\"", "url.length < 2 ? \"(native, gc, idle)\" : \"this program\""]),
  m(PRO, "bucket", ["urls.get(id) ?? \"\"", "urls.get(id) ?? \"node:missing\""]),
  m(PRO, "bucket", ["urls.get(id) ?? \"\"", "urls.get(id) ?? \"x\""]),
  m(PRO, "sum", ["(total.get(name) ?? 0) + (profile.timeDeltas[i] ?? 0)", "(profile.timeDeltas[i] ?? 0)"]),
  m(PRO, "sum", ["(total.get(name) ?? 0) + (profile.timeDeltas[i] ?? 0)", "Math.max(total.get(name) ?? 0, profile.timeDeltas[i] ?? 0)"]),
  m(PRO, "sum", ["(total.get(name) ?? 0) + (profile.timeDeltas[i] ?? 0)", "(total.get(name) ?? 0) + (profile.timeDeltas[i + 1] ?? 0)"]),
  m(PRO, "sum", ["(total.get(name) ?? 0) + (profile.timeDeltas[i] ?? 0)", "(total.get(name) ?? 0) + 1"]),
  m(PRO, "sort", ["b[1] - a[1] || (a[0] < b[0] ? -1 : 1)", "a[1] - b[1] || (a[0] < b[0] ? -1 : 1)"]),
  m(PRO, "sort", ["b[1] - a[1] || (a[0] < b[0] ? -1 : 1)", "b[1] - a[1] || (a[0] < b[0] ? 1 : -1)"]),
  m(PRO, "sort", ["b[1] - a[1] || (a[0] < b[0] ? -1 : 1)", "b[1] - a[1]"]),
  m(PRO, "sort", ["b[1] - a[1] || (a[0] < b[0] ? -1 : 1)", "b[1] - a[1] || a[0].localeCompare(b[0])"]),
  m(PRO, "culprit", ["const NOT_PACKAGES = [\"node internals\", \"(native, gc, idle)\", \"this program\"];", "const NOT_PACKAGES = [\"node internals\", \"(native, gc, idle)\"];"]),
  m(PRO, "culprit", ["const NOT_PACKAGES = [\"node internals\", \"(native, gc, idle)\", \"this program\"];", "const NOT_PACKAGES = [\"(native, gc, idle)\", \"this program\"];"]),
  m(PRO, "culprit", ["const NOT_PACKAGES = [\"node internals\", \"(native, gc, idle)\", \"this program\"];", "const NOT_PACKAGES = [\"node internals\", \"this program\"];"]),
  m(PRO, "culprit", ["selfTime(profile).find(([name]) => !NOT_PACKAGES.includes(name))?.[0]", "selfTime(profile).at(-1)?.[0]"]),
  m(PRO, "culprit", ["selfTime(profile).find(([name]) => !NOT_PACKAGES.includes(name))?.[0]", "selfTime(profile).find(([name]) => !NOT_PACKAGES.includes(name))?.[0] ?? \"none\""]),
  m(PER, "compare", ["const difference = (a[i] ?? 0) - (b[i] ?? 0);", "const difference = String(a[i] ?? 0).localeCompare(String(b[i] ?? 0));"]),
  m(PER, "compare", ["for (let i = 0; i < 3; i++) {", "for (let i = 0; i < 2; i++) {"]),
  m(PER, "compare", ["for (let i = 0; i < 3; i++) {", "for (let i = 1; i < 3; i++) {"]),
  m(PER, "compare", ["const parse = (version: string): number[] => version.split(\".\").map(Number);", "const parse = (version: string): number[] => version.split(\".\").map(Number).slice(0, 2);"]),
  m(PER, "operator", ["if (operator === \">=\") return compare(version, base) >= 0;", "if (operator === \">=\") return compare(version, base) > 0;"]),
  m(PER, "operator", ["if (operator === \"<\") return compare(version, base) < 0;", "if (operator === \"<\") return compare(version, base) <= 0;"]),
  m(PER, "operator", ["if (operator === \"\") return compare(version, base) === 0;", "if (operator === \"\") return compare(version, base) >= 0;"]),
  m(PER, "operator", ["if (operator === \"\") return compare(version, base) === 0;", "if (operator === \"\") return compare(version, upperOf(base)) < 0;"]),
  m(PER, "upper", ["[base[0] as number, (base[1] as number) + 1, 0]", "[base[0] as number, (base[1] as number) + 1, 1]"]),
  m(PER, "upper", ["[(base[0] as number) + 1, 0, 0]", "[(base[0] as number) + 1, 0, 1]"]),
  m(PER, "upper", ["[(base[0] as number) + 1, 0, 0]", "[(base[0] as number) + 2, 0, 0]"]),
  m(PER, "upper", ["compare(version, base) >= 0 && compare(version, upper) < 0", "compare(version, base) >= 0 && compare(version, upper) <= 0"]),
  m(PER, "upper", ["compare(version, base) >= 0 && compare(version, upper) < 0", "compare(version, upper) < 0"]),
  m(PER, "upper", ["compare(version, base) >= 0 && compare(version, upper) < 0", "compare(version, base) >= 0"]),
  m(PER, "upper", ["compare(version, base) >= 0 && compare(version, upper) < 0", "compare(version, base) > 0 && compare(version, upper) < 0"]),
  m(PER, "tilde", ["operator === \"~\"", "operator === \"^\""]),
  m(PER, "range", ["alternative.trim().split(/\\s+/).every((comparator) => accepts(comparator, wanted))", "alternative.trim().split(/\\s+/).some((comparator) => accepts(comparator, wanted))"]),
  m(PER, "range", ["range.split(\"||\").some((alternative) =>", "range.split(\"||\").every((alternative) =>"]),
  m(PER, "range", ["range.split(\"||\").some((alternative) =>", "range.split(\"||\").slice(0, 1).some((alternative) =>"]),
  m(PER, "range", ["alternative.trim().split(/\\s+/)", "alternative.trim().split(/\\s+/).slice(0, 1)"]),
  m(PER, "range", ["alternative.trim().split(/\\s+/)", "alternative.split(/\\s+/)"]),
  m(PER, "syntax", ["if (match === null) throw new RangeError(`not a comparator: ${comparator}`);", "if (match === null) return false;"]),
  m(PER, "syntax", ["/^(\\^|~|>=|<)?(\\d+\\.\\d+\\.\\d+)$/", "/^(\\^|~|>=|<)?(\\d+\\.\\d+\\.\\d+)/"]),
  m(PER, "syntax", ["/^(\\^|~|>=|<)?(\\d+\\.\\d+\\.\\d+)$/", "/(\\^|~|>=|<)?(\\d+\\.\\d+\\.\\d+)$/"]),
  m(PER, "syntax", ["/^(\\^|~|>=|<)?(\\d+\\.\\d+\\.\\d+)$/", "/^(\\^|~|>=|<|>)?(\\d+\\.\\d+\\.\\d+)$/"]),
  m(PER, "blockers", ["version !== undefined && !satisfies(range, version)", "version === undefined || !satisfies(range, version)"]),
  m(PER, "blockers", ["version !== undefined && !satisfies(range, version)", "!satisfies(range, version ?? \"0.0.0\")"]),
  m(PER, "blockers", ["version !== undefined && !satisfies(range, version)", "version !== undefined && satisfies(range, version)"]),
  m(PER, "blockers", ["Object.entries(peers)", "Object.entries(installed)"]),
  m(PER, "blockers", [".map(([name]) => name);", ".map(([name]) => name)\n    .sort();"]),
  m(PER, "blockers", [".map(([name]) => name);", ".map(([name]) => name)\n    .slice(0, 1);"]),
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
