// file: examples/5.4/exercises/manual-mutants.mjs
// The hand-written mutants of the exercise solutions (Section 5.4.14): semantic changes
// the generator of ../mutate.mjs does not invent (a status code, a header, a pipe, a
// schema, a destroy, a serializer). Each has a class and one or more exact
// text edits; an edit whose text is not in the file exactly once stops the listing.
//   node manual-mutants.mjs list <root>
//   node manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const S = "examples/5.4/solutions";
const ROUTES = `${S}/ex-routes/routes.mts`;
const ACC = `${S}/ex-accepted/accepted.mts`;
const PATCH = `${S}/ex-patch/patch.mts`;
const LIMIT = `${S}/ex-limit/limit.mts`;
const EXPORT = `${S}/ex-export/export.mts`;
const LEAK = `${S}/ex-leak/leak.mts`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(ROUTES, "order", ['  @Get("export") all(): { export: boolean } {\n    return { export: true };\n  }\n  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {\n    return { ref };\n  }\n}\n', '  @Get(":ref") one(@Param("ref") ref: string): { ref: string } {\n    return { ref };\n  }\n  @Get("export") all(): { export: boolean } {\n    return { export: true };\n  }\n}\n']),
  m(ROUTES, "prediction", ['\'{"ref":"export"}\'', '\'{"export":true}\'']),
  m(ROUTES, "prefix", ['@Controller("fixed")', '@Controller("swapped")']),
  m(ROUTES, "route", ['@Get("export") all(): { export: boolean } {\n    return { export: true };\n  }\n  @Get(":ref")', '@Get("exports") all(): { export: boolean } {\n    return { export: true };\n  }\n  @Get(":ref")']),
  m(ACC, "status", ["@HttpCode(HttpStatus.ACCEPTED)", "@HttpCode(HttpStatus.OK)"]),
  m(ACC, "status", ["@Post() @HttpCode(HttpStatus.ACCEPTED)", "@Post()"]),
  m(ACC, "header", ['res.location("/jobs/J-1");', 'res.location("/jobs/J-2");']),
  m(ACC, "header", ['    res.location("/jobs/J-1");\n', ""]),
  m(ACC, "passthrough", ["@Res({ passthrough: true })", "@Res()"]),
  m(ACC, "body", ['return { id: "J-1" };', 'return { id: "J-0" };']),
  m(ACC, "prediction", ['"times out";', '"answers";']),
  m(PATCH, "partial", ["orderBody.partial()", "orderBody"]),
  m(PATCH, "partial", ["orderBody.partial()", "orderBody.pick({ qty: true })"]),
  m(PATCH, "pipe", ['pipes: [coded("INVALID_PATCH")]', 'pipes: [coded("INVALID_ORDER")]']),
  m(PATCH, "pipe", ['{ schema: patchBody, pipes: [coded("INVALID_PATCH")] }', '{ schema: patchBody }']),
  m(PATCH, "schema", ["@Body({ schema: patchBody,", "@Body({ schema: orderBody,"]),
  m(PATCH, "guard", ["withSchema.length > 0 && withSchema.every", "withSchema.every"]),
  m(PATCH, "guard", ["withSchema.every((arg) => arg.pipes.length > 0)", "withSchema.some((arg) => arg.pipes.length > 0)"]),
  m(PATCH, "guard", ["arg.schema !== undefined", "arg.schema === undefined"]),
  m(PATCH, "guard", ["arg.pipes.length > 0)", "true)"]),
  m(PATCH, "guard", ["method) as", "\"patch\") as"]),
  m(LIMIT, "prediction", ['"0": { pipe: "200:0", schema: "400" }', '"0": { pipe: "400", schema: "400" }']),
  m(LIMIT, "prediction", ['"101": { pipe: "200:101", schema: "400" }', '"101": { pipe: "200:101", schema: "200:101" }']),
  m(LIMIT, "prediction", ['"007": { pipe: "200:7", schema: "200:7" }', '"007": { pipe: "200:7", schema: "400" }']),
  m(LIMIT, "prediction", ['"": { pipe: "200:20", schema: "200:20" }', '"": { pipe: "400", schema: "200:20" }']),
  m(LIMIT, "choice", ['choice: "pipe" | "schema" = "schema"', 'choice: "pipe" | "schema" = "pipe"']),
  m(LIMIT, "default", ["new DefaultValuePipe(20), ParseIntPipe", "ParseIntPipe"]),
  m(LIMIT, "schema", [".min(1).max(100).default(20)", ".min(1).default(20)"]),
  m(LIMIT, "schema", [".min(1).max(100).default(20)", ".max(100).default(20)"]),
  m(LIMIT, "schema", [".min(1).max(100).default(20)", ".min(1).max(100)"]),
  m(LIMIT, "pipe", ["pipes: [StandardSchemaValidationPipe]", "pipes: []"]),
  m(EXPORT, "stream", ["new StreamableFile(stream, { type: \"application/x-ndjson\" })", "new StreamableFile(Readable.from(rows.open()), { type: \"application/x-ndjson\" })"]),
  m(EXPORT, "type", ['{ type: "application/x-ndjson" }', '{ type: "application/json" }']),
  m(EXPORT, "type", ['new StreamableFile(stream, { type: "application/x-ndjson" })', "new StreamableFile(stream)"]),
  m(EXPORT, "line", ["yield `${JSON.stringify(row)}\\n`;", "yield JSON.stringify(row);"]),
  m(EXPORT, "wrapper", ["Readable.from(lines(rows.open() as AsyncIterable<Row>))", "Readable.from(rows.open() as AsyncIterable<Row>)"]),
  m(EXPORT, "buffered", ["const stream = Readable.from(lines(rows.open() as AsyncIterable<Row>));\n    return new StreamableFile(stream,", "const stream = Readable.from([...[]]);\n    return new StreamableFile(stream,"]),
  m(LEAK, "mapped", ["return { id: stored.id, name: stored.name };", "return stored as never;"]),
  m(LEAK, "mapped", ["name: stored.name }", "name: stored.name, passwordHash: stored.passwordHash }"]),
  m(LEAK, "interceptor", ["@UseInterceptors(StandardSchemaSerializerInterceptor)\n", ""]),
  m(LEAK, "serialize", ["@SerializeOptions({ schema: publicUser })\n", ""]),
  m(LEAK, "schema", ["z.object({ id: z.string(), name: z.string() })", "z.object({ id: z.string(), name: z.string(), passwordHash: z.string() })"]),
  m(LEAK, "pipe", ["pipes: [StandardSchemaValidationPipe]", "pipes: []"]),
  m(LEAK, "signup", ["z.string().min(1).max(40)", "z.string().min(1)"]),
  m(LEAK, "signup", ["z.string().min(1).max(40)", "z.string().max(40)"]),
  m(LEAK, "signup", ["z.string().min(1).max(40)", "z.string().min(1).max(41)"]),
  m(LEAK, "pipe", ["new ValidationPipe({ whitelist: true, transform: true })", "new ValidationPipe({ transform: true })"]),
  m(LEAK, "pipe", ["new ValidationPipe({ whitelist: true, transform: true })", "new ValidationPipe({ whitelist: true })"]),
  m(LEAK, "dto", ["@IsString() @Length(1, 40) name!: string;", "@IsString() name!: string;"]),
  m(LEAK, "prediction", ['loose: ["name", "role"]', 'loose: ["name"]']),
  m(LEAK, "prediction", ['whitelisted: ["name"]', 'whitelisted: ["name", "role"]']),
  m(LEAK, "prediction", ['schema: ["name"]', 'schema: ["name", "role"]']),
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
