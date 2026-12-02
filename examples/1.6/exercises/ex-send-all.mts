// Starter for the exercise "Guided: send confirmations" (Section 1.6.10). Copy this
// file to examples/1.6/solutions/ex-send-all.mts and fix it there.

interface Confirmation {
  readonly orderId: string;
  readonly email: string;
}

const outbox: string[] = []; // order ids whose email has gone out

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function sendEmail(confirmation: Confirmation): Promise<void> {
  await wait(10); // stands in for the mail server's reply
  outbox.push(confirmation.orderId);
}

// Bug: forEach ignores the promise each async callback returns (Section 1.6.4), so
// sendAll returns before a single email is sent.
async function sendAll(confirmations: readonly Confirmation[]): Promise<number> {
  let sent = 0;
  confirmations.forEach(async (confirmation) => {
    await sendEmail(confirmation);
    sent += 1;
  });
  return sent;
}

async function main(): Promise<void> {
  const sent = await sendAll([
    { orderId: "A-1001", email: "ann@example.com" },
    { orderId: "A-1002", email: "ben@example.com" },
    { orderId: "A-1003", email: "cy@example.com" },
  ]);
  console.log("sent:", sent);
  console.log("outbox when sendAll settled:", outbox.length);
}

main();
