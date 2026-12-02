// file: examples/1.6/solutions/ex-send-all-demo.mts
// The starter's three confirmations, sent both ways
import { sendAllParallel, sendAllSequential } from "./ex-send-all.mts";
import type { Confirmation } from "./ex-send-all.mts";

const outbox: string[] = []; // order ids whose email has gone out

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function sendEmail(confirmation: Confirmation): Promise<void> {
  await wait(10); // stands in for the mail server's reply
  outbox.push(confirmation.orderId);
}

const confirmations: Confirmation[] = [
  { orderId: "A-1001", email: "ann@example.com" },
  { orderId: "A-1002", email: "ben@example.com" },
  { orderId: "A-1003", email: "cy@example.com" },
];

async function main(): Promise<void> {
  console.log("sequential sent:", await sendAllSequential(confirmations, sendEmail));
  console.log("outbox:", outbox.length);
  console.log("parallel sent:", await sendAllParallel(confirmations, sendEmail));
  console.log("outbox:", outbox.length);
}

main();
