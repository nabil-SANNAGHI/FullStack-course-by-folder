// file: examples/1.7/quiz/q1-finally.mts
function total(): number {
  let sum = 10;
  try {
    return sum;
  } finally {
    sum = 99;
    console.log(`finally: sum is ${sum}`);
  }
}

function label(): string {
  try {
    throw new Error("label failed");
  } finally {
    return "fallback"; // a return statement inside finally
  }
}

console.log(total());
try {
  console.log(label());
} catch (error: unknown) {
  console.log(`caught ${String(error)}`);
}
