// file: examples/4.2/share-array.mts (does an array used by many objects copy once?)
import { MessageChannel } from "node:worker_threads";

type Order = { id: number; lines: number[] };
const lines = [1, 2, 3, 4, 5, 6, 7, 8];
const make = (own: boolean) =>
  Array.from({ length: 200_000 }, (_, id): Order => {
    return { id, lines: own ? [...lines] : lines };
  });

const { port1, port2 } = new MessageChannel();
function post(label: string, orders: Order[]): void {
  const start = performance.now();
  port1.postMessage(orders);
  const ms = (performance.now() - start).toFixed(1);
  console.log(label, "postMessage returned after", ms, "ms");
}
post("one lines array for 200,000 orders:", make(false));
post("a lines array per order:           ", make(true));

port1.postMessage([{ id: 0, lines }, { id: 1, lines }]);
port1.postMessage([{ id: 2, lines }]);
const received: Order[][] = [];
port2.on("message", (orders: Order[]) => {
  received.push(orders);
  if (received.length < 4) return;
  const [, , first, second] = received as [Order[], Order[], Order[], Order[]];
  console.log("one message, same array:", first[0]?.lines === first[1]?.lines);
  console.log("two messages, same array:", first[0]?.lines === second[0]?.lines);
  port2.close();
});
