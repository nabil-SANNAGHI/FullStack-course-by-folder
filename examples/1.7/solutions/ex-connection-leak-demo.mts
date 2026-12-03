// file: examples/1.7/solutions/ex-connection-leak-demo.mts
// The starter's run: the work fails and so does close.
import { FakeConnection, withConnection } from "./ex-connection-leak.mts";

async function main(): Promise<void> {
  try {
    await withConnection(
      async () => new FakeConnection(true, []), // close will fail
      (connection) => connection.query(""), // and so will the work
    );
  } catch (error: unknown) {
    console.log(String(error));
    if (error instanceof SuppressedError) {
      console.log(`  error: ${String(error.error)}`); // the close's error
      console.log(`  suppressed: ${String(error.suppressed)}`); // the work's error
    }
  }
}

main();
