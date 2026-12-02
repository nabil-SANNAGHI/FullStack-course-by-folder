// file: examples/1.7/broken/using-not-disposable.mts
// Broken on purpose: a plain object has no [Symbol.dispose]() method.
function openConnection(): { close(): void } {
  return { close: () => console.log("closed") };
}

try {
  using connection = openConnection();
  connection.close();
} catch (error: unknown) {
  console.log(String(error));
}
