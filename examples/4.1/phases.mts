// file: examples/4.1/phases.mts
import { readFile } from "node:fs";
import { connect, createServer } from "node:net";

const server = createServer((socket) => socket.end());
server.listen(3601, () => {
  const client = connect(3601);
  client.on("connect", () => {
    console.log("-- inside a poll-phase callback --");
    setTimeout(() => console.log("timers: setTimeout 0"), 0);
    setImmediate(() => console.log("check: setImmediate"));
    readFile(import.meta.filename, () => console.log("poll: readFile callback"));
    client.on("close", () => {
      console.log("close: socket 'close'");
      server.close();
    });
    client.destroy();
    process.nextTick(() => console.log("not a phase: nextTick"));
  });
});
