// file: examples/4.6/onhwm.mts
// events.on buffers what nobody has read yet. Pick: node onhwm.mts <mode>
import { EventEmitter, on } from "node:events";

class Pausable extends EventEmitter {
  pauses = 0;
  resumes = 0;
  pause() {
    this.pauses++;
  }
  resume() {
    this.resumes++;
  }
}

const mode = process.argv[2] ?? "default";
const source = new Pausable();
const total = mode === "default" ? 100_000 : 10;
const options =
  mode === "default" ? {} : { highWaterMark: 4, lowWaterMark: 1 };
const events = on(source, "n", { ...options, close: ["end"] });
for (let i = 0; i < total; i++) source.emit("n", i); // nobody has read yet
source.emit("end");
console.log(mode, "- pause calls before first read:", source.pauses);
let received = 0;
for await (const _event of events) received++;
console.log(mode, "- received", received, "pauses", source.pauses,
  "resumes", source.resumes);
