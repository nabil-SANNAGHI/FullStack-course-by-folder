// file: examples/5.1/lab-a-manual-mutants.mjs
// The hand-written mutants of Lab A (Section 5.1.11): the structural changes the
// generator of mutate.mjs cannot invent (a route moved, a .all removed, the body parser
// mounted for every route) and the same facts in the Part 04 server, which the suite
// also runs. Each has a class and one or more exact text edits; an edit whose text is not
// in the file exactly once stops the listing. Usage:
//   node lab-a-manual-mutants.mjs list <root>
//   node lab-a-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROUTER = "api-express/src/orders/router.mts";
const BASE = "server/src/http/http-server.mts";
const exportRoute = `  router.route("/orders/export")
    .get(async (_req: Request, res: Response) => {
      res.status(200).type("application/x-ndjson");
      await pipeline(exportLines(), res);
    })
    .all(notAllowed("GET"));

`;
const refHead = `  router.route("/orders/:ref")`;
const ordersHead = `  // The body parser sits on the POST only`;
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  // router.mts: order, .all and the body parser
  { ...m(ROUTER, "route order", [exportRoute, ""],
    [ordersHead, `${exportRoute}${ordersHead}`]),
    show: ["/orders/export before /orders/:ref", "/orders/export after /orders/:ref"] },
  m(ROUTER, ".all removed", [`status(200).json({ status: "ok" }))\n    .all(notAllowed("GET"));`,
    `status(200).json({ status: "ok" }));`]),
  m(ROUTER, ".all removed", [`    })\n    .all(notAllowed("GET"));\n\n${refHead}`,
    `    });\n\n${refHead}`]),
  m(ROUTER, ".all removed", [`      res.status(200).json(order);\n    })\n    .all(notAllowed("GET"));`,
    `      res.status(200).json(order);\n    });`]),
  m(ROUTER, ".all removed", [`    })\n    .all(notAllowed("POST"));`, `    });`]),
  { ...m(ROUTER, "body parser", [`.post(express.json({ limit: bodyLimit }), async`,
    `.post(async`], [`  router.route("/health")`,
    `  router.use(express.json({ limit: bodyLimit }));\n  router.route("/health")`]),
    show: ["express.json on the POST only", "express.json on every route"] },
  m(ROUTER, "body parser", [`express.json({ limit: bodyLimit })`, `express.json()`]),
  m(ROUTER, "location", [`encodeURIComponent(parsed.value.ref)`, `parsed.value.ref`]),
  m(ROUTER, "location", [`      res.set("location", \`/orders/\${encodeURIComponent(parsed.value.ref)}\`);\n`,
    ""]),
  m(ROUTER, "export", [`res.status(200).type("application/x-ndjson");`,
    `res.status(200);`]),
  m(ROUTER, "export", [`      await pipeline(exportLines(), res);`,
    `      pipeline(exportLines(), res);`]),
  // the Part 04 server: the same facts, found by the suite
  m(BASE, "allow", [`if (method !== "GET") return notAllowed(res, "GET");\n      return send(res, 200, { status`,
    `if (method !== "GET") return notAllowed(res, "POST");\n      return send(res, 200, { status`]),
  m(BASE, "allow", [`if (method !== "POST") return notAllowed(res, "POST");`,
    `if (method !== "POST") return notAllowed(res, "GET");`]),
  m(BASE, "allow", [`      if (method !== "GET") return notAllowed(res, "GET");\n      if (pathname === "/orders/export")`,
    `      if (method !== "GET") return notAllowed(res, "POST");\n      if (pathname === "/orders/export")`]),
  m(BASE, "allow", [`res.setHeader("allow", allow);`, ``]),
  m(BASE, "location", [`      res.setHeader("location", \`/orders/\${encodeURIComponent(parsed.value.ref)}\`);\n`,
    ""]),
  m(BASE, "location", [`encodeURIComponent(parsed.value.ref)`, `parsed.value.ref`]),
  m(BASE, "status", [`return send(res, 201, { ref: parsed.value.ref });`,
    `return send(res, 200, { ref: parsed.value.ref });`]),
  m(BASE, "status", [`if (order === undefined) return send(res, 404,`,
    `if (order === undefined) return send(res, 200,`]),
  m(BASE, "status", [`throw new HttpError(400, "INVALID_ORDER", parsed.error.message);`,
    `throw new HttpError(422, "INVALID_ORDER", parsed.error.message);`]),
  m(BASE, "body", [`return send(res, 200, { status: "ok" });`, `return send(res, 200, { status: "up" });`]),
  m(BASE, "export", [`"content-type": "application/x-ndjson"`, `"content-type": "text/plain"`]),
  m(BASE, "export", [`      if (pathname === "/orders/export") {`, `      if (pathname === "/orders/exports") {`]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

function parses(text) {
  const dir = mkdtempSync(join(tmpdir(), "mutant-parse-"));
  try {
    writeFileSync(join(dir, "m.mjs"), stripTypeScriptTypes(text));
    return spawnSync(process.execPath, ["--check", join(dir, "m.mjs")]).status === 0;
  } catch {
    return false;
  } finally {
    rmSync(dir, { recursive: true, force: true });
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
    const [from, to] = mutant.show ?? mutant.edits[0];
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
  if (!parses(text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
