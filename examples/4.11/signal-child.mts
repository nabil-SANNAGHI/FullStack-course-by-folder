// file: examples/4.11/signal-child.mts
// A process that waits to be stopped. Mode: none, handler or reraise.
const mode = process.argv[2] ?? "none";
const timer = setInterval(() => {}, 1_000);

process.on("exit", (code) => console.log(`exit event, code ${code}`));

if (mode === "handler") {
  process.once("SIGTERM", () => {
    console.log("SIGTERM seen");
    clearInterval(timer);
    process.exitCode = 0;
  });
}
if (mode === "reraise") {
  process.once("SIGTERM", () => {
    console.log("SIGTERM seen");
    process.kill(process.pid, "SIGTERM");
  });
}
console.log("up");
