// file: examples/4.10/cpu-capture.mts
// Two in-process ways to capture a CPU profile of main() from cpu-work.mts.
// Usage: node examples/4.10/cpu-capture.mts v8        v8.startCpuProfile
//        node examples/4.10/cpu-capture.mts session   node:inspector Session
import { Session } from "node:inspector";
import { startCpuProfile } from "node:v8";
import { main } from "./cpu-work.mts";

const keys = (profile: object): string => Object.keys(profile).join(",");

if (process.argv[2] === "v8") {
  const handle = startCpuProfile({ sampleInterval: 1 });
  main();
  const text = handle.stop();
  console.log(`stop() returned a ${typeof text}`);
  console.log(`parsed keys: ${keys(JSON.parse(text) as object)}`);
} else if (process.argv[2] === "session") {
  const session = new Session();
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.start");
  main();
  session.post("Profiler.stop", (error, result) => {
    if (error !== null) throw error;
    console.log(`result keys: ${keys(result)}`);
    console.log(`profile keys: ${keys(result.profile)}`);
    session.disconnect();
  });
} else {
  throw new Error("usage: cpu-capture.mts v8|session");
}
