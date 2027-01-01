// file: examples/5.2/solutions/ex-midstream/midstream-test.mts
// Solution of exercise 6 (Sections 5.2.3, 5.2.9). Two things a test of this failure
// must do. It reads the body chunk by chunk, so the line that arrived is kept when the
// read then fails. And it waits for the log row with a bound: the client sees the cut
// before the error layer runs, so the row is not there yet when the read fails.
import type { Target } from "../../exercises/ex-midstream/midstream-test.mts";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function provesMidstream(start: () => Promise<Target>): Promise<boolean> {
  const target = await start();
  try {
    const res = await fetch(`${target.url}/orders/export`, {
      headers: { "x-request-id": "ex-6" },
      signal: AbortSignal.timeout(5000),
    });
    let text = "";
    let cut = false;
    try {
      for await (const chunk of res.body ?? []) text += new TextDecoder().decode(chunk);
    } catch {
      cut = true; // the connection was destroyed: the read rejected
    }
    const failed = () => target.rows.filter((row) => row["msg"] === "request failed");
    const deadline = Date.now() + 1000;
    while (failed().length === 0 && Date.now() < deadline) await sleep(10);
    await sleep(100); // a second row, if the app writes one, is written by now
    const [row] = failed();
    return res.status === 200 && cut && text.split("\n").length === 2 &&
      !text.includes("error") && failed().length === 1 &&
      row?.["level"] === "error" && row["code"] === "INTERNAL" &&
      row["requestId"] === "ex-6";
  } finally {
    await target.close();
  }
}
