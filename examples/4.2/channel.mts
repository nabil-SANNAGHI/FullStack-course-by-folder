// file: examples/4.2/channel.mts (a MessageChannel: two linked ports)
import { MessageChannel, Worker } from "node:worker_threads";

const { port1, port2 } = new MessageChannel();
const worker = new Worker(new URL("./w-ports.mts", import.meta.url), {
  workerData: { port: port2 },
  transferList: [port2], // a port must be listed to travel
});
port1.on("message", (text: string) => console.log("main got:", text));
port1.on("close", () => {
  console.log("main saw close");
  void worker.terminate();
});
port1.postMessage("ping");
