// file: examples/4.9/abort-docs.mjs
// Prints what the v26.x child_process page says about aborting `execFile` and `spawn`
// and about their `killSignal` option. Usage: node abort-docs.mjs child_process.json
import fs from "node:fs";
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/ ([,.])/g, "$1").replace(/&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, " ").trim();
const wrap = (s) => { let line = ""; const o = [];
  for (const w of s.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n"); };
const methods = {};
(function walk(n, method) {
  if (n && typeof n === "object") {
    if (n.type === "method" && ["execFile", "spawn"].includes(n.name)) {
      method = n.name; methods[method] ??= { desc: "", options: {} };
    }
    if (method && typeof n.desc === "string" && n.type === "method") methods[method].desc += " " + n.desc;
    if (method && typeof n.textRaw === "string") {
      const m = /^`(signal|killSignal)`/.exec(n.textRaw);
      if (m) methods[method].options[m[1]] = n.desc ?? "";
    }
    for (const k of Object.keys(n)) walk(n[k], method);
  }
})(JSON.parse(fs.readFileSync(process.argv[2], "utf8")));
for (const method of ["execFile", "spawn"]) {
  const abort = /If the signal option is enabled.*?AbortError/.exec(text(methods[method].desc));
  console.log(wrap(`${method} signal: ${abort ? abort[0] : "NOT FOUND"}`));
  if (!("killSignal" in methods[method].options)) throw new Error("no option");
  const kill = text(methods[method].options.killSignal ?? "");
  console.log(wrap(`${method} killSignal: ${kill === "" ? "(no description in the page)" : kill}`));
}
