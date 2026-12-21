// file: examples/4.1/net-server.mts
import { readdirSync, readFile, readFileSync } from "node:fs";
import { createServer } from "node:http";

function workers(): number {
  return readdirSync("/proc/self/task").filter(
    (id) => readFileSync(`/proc/self/task/${id}/comm`, "utf8").trim() === "libuv-worker",
  ).length;
}

createServer((req, res) => {
  const reply = () => res.end(`libuv workers: ${workers()}\n`);
  if (req.url === "/file") readFile(import.meta.filename, reply);
  else reply();
}).listen(3601);
