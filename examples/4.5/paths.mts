// file: examples/4.5/paths.mts
// node:path works on strings only; file URLs and paths convert both ways.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

console.log("join   :", path.join("/data", "orders", "../x.json"));
console.log("join   :", path.join("/data", "/etc/passwd"));
console.log("resolve:", path.resolve("/data", "/etc/passwd"));
console.log("relative:", path.relative("/data", "/etc"));
const dotfile = JSON.stringify(path.extname(".bashrc"));
console.log("extname:", path.extname("a.tar.gz"), dotfile);
console.log("parse  :", path.parse("/data/orders/a.json"));
console.log("filename:", import.meta.filename === fileURLToPath(import.meta.url));
console.log("dirname :", import.meta.dirname === path.dirname(import.meta.filename));
console.log("toURL  :", pathToFileURL("/tmp/a b#1/x%.json").href);
console.log("toPath :", fileURLToPath("file:///data/a%20b/%E2%82%AC.json"));
console.log("toPath :", fileURLToPath("file:///data/a/%2e%2e/b"));
for (const bad of ["https://example.com/x", "file://host/x"]) {
  try {
    fileURLToPath(bad);
  } catch (error) {
    console.log("error  :", (error as NodeJS.ErrnoException).code);
  }
}
