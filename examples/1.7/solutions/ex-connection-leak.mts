// file: examples/1.7/solutions/ex-connection-leak.mts
// Solution to "Challenge: keep both errors" (Section 1.7.10). This module prints
// nothing; ex-connection-leak-demo.mts runs it.

export class FakeConnection {
  readonly #closeFails: boolean;
  readonly #log: string[];

  constructor(closeFails: boolean, log: string[]) {
    this.#closeFails = closeFails;
    this.#log = log;
  }

  async query(sql: string): Promise<number> {
    if (sql === "") throw new Error("query failed");
    return 3; // rows found
  }

  async close(): Promise<void> {
    this.#log.push("close");
    if (this.#closeFails) throw new Error("close failed"); // say the network is gone
  }

  // await using calls this at the end of the block, on every exit path.
  async [Symbol.asyncDispose](): Promise<void> {
    await this.close();
  }
}

export async function withConnection(
  connect: () => Promise<FakeConnection>,
  work: (connection: FakeConnection) => Promise<number>,
): Promise<number> {
  await using connection = await connect();
  return await work(connection); // await: close only after the work has settled
}
