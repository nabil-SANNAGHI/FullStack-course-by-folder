// file: examples/1.7/exercises/ex-connection-leak.mts
// Starter for the exercise "Challenge: keep both errors" (Section 1.7.10). Copy this
// file to examples/1.7/solutions/ex-connection-leak.mts and extend it there.

class FakeConnection {
  readonly #closeFails: boolean;

  constructor(closeFails: boolean) {
    this.#closeFails = closeFails;
  }

  async query(sql: string): Promise<number> {
    if (sql === "") throw new Error("query failed");
    return 3; // rows found
  }

  async close(): Promise<void> {
    if (this.#closeFails) throw new Error("close failed"); // say the network is gone
  }
}

async function withConnection(
  connect: () => Promise<FakeConnection>,
  work: (connection: FakeConnection) => Promise<number>,
): Promise<number> {
  const connection = await connect();
  try {
    return await work(connection);
  } finally {
    await connection.close(); // if this throws, the work's error is lost
  }
}

async function main(): Promise<void> {
  try {
    await withConnection(
      async () => new FakeConnection(true), // close will fail
      (connection) => connection.query(""), // and so will the work
    );
  } catch (error: unknown) {
    console.log(String(error));
  }
}

main();
