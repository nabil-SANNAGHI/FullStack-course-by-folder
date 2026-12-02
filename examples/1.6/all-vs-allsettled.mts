// file: examples/1.6/all-vs-allsettled.mts
const orderIds = ["A-1", "B-1", "C-1"];

async function sendConfirmation(orderId: string): Promise<string> {
  await null; // stands in for the mail service's latency
  if (orderId === "B-1") throw new Error(`mailbox full for ${orderId}`);
  return orderId;
}

async function brokenReport(): Promise<void> {
  try {
    const sent = await Promise.all(orderIds.map(sendConfirmation));
    console.log("sent:", sent);
  } catch (error: unknown) {
    console.log("report lost:", String(error)); // which mails went out? unknown here
  }
}

async function fixedReport(): Promise<void> {
  const results = await Promise.allSettled(orderIds.map(sendConfirmation));
  const sent: string[] = [];
  const failed: string[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") sent.push(r.value);
    else failed.push(String(r.reason));
  }
  console.log(`sent ${sent.length}:`, sent);
  console.log(`failed ${failed.length}:`, failed);
}

async function main(): Promise<void> {
  await brokenReport();
  await fixedReport();
}

main();
