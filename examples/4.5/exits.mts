// file: examples/4.5/exits.mts
// How does each way of ending the process end? node exits.mts <mode>
const mode = process.argv[2] ?? "natural";
process.on("exit", (code) => console.log(`  'exit' event saw ${code}`));
process.on("beforeExit", () => console.log("  'beforeExit' ran"));
setTimeout(() => console.log("  the timer ran"), 50);
switch (mode) {
  case "natural": break;
  case "exitCode": process.exitCode = 3; break;
  case "exit": process.exit(4);
  case "exit-bare": process.exit(); // no code: 0, or process.exitCode if set
  case "throw": throw new Error("boom");
  case "reject": void Promise.reject(new Error("boom")); break;
  case "string": process.exitCode = "5" as unknown as number; break;
  case "bad": process.exitCode = "abc" as unknown as number; break;
  case "256": process.exitCode = 256; break;
  case "both": process.exitCode = 7; process.exit(); // 7: exit() reads exitCode
}
