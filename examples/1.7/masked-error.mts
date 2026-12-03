// file: examples/1.7/masked-error.mts
class Connection {
  close(): void {
    throw new Error("close failed"); // a cleanup that fails, say the network is gone
  }

  [Symbol.dispose](): void {
    this.close();
  }
}

function brokenSave(): void {
  const connection = new Connection();
  try {
    throw new Error("save failed"); // the real problem
  } finally {
    connection.close(); // throws: "save failed" is lost (Section 1.7.3)
  }
}

function fixedSave(): void {
  using _connection = new Connection();
  throw new Error("save failed");
}

for (const save of [brokenSave, fixedSave]) {
  try {
    save();
  } catch (error: unknown) {
    console.log(`${save.name}: ${String(error)}`);
    if (error instanceof SuppressedError) {
      console.log(`  error: ${String(error.error)}`);
      console.log(`  suppressed: ${String(error.suppressed)}`);
    }
  }
}
