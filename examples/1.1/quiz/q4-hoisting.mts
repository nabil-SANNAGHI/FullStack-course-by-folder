// file: examples/1.1/quiz/q4-hoisting.mts
function report(): void {
  try {
    console.log(describe("A-1001"));
    console.log(region);
    console.log(currency);
  } catch (error) {
    console.log(String(error));
  }
}

report(); // called before the three declarations below run

function describe(orderId: string): string {
  return `order ${orderId}`;
}
var region = "eu";
let currency = "EUR";

report(); // called again, after they ran
