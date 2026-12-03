// file: examples/1.7/export-cleanup.mts
import { ValidationError } from "./app-error.mts";

interface Row {
  readonly ref: string;
  readonly total: number; // integer minor units
}

let openConnections = 0; // a fake database: counts connections not yet closed

class Connection {
  constructor() {
    openConnections += 1;
  }

  async write(row: Row): Promise<void> {
    await Promise.resolve(); // stands in for a round trip to the database
    if (row.total < 0) throw new ValidationError(`negative total in ${row.ref}`);
  }

  close(): void {
    openConnections -= 1;
  }
}

async function exportRows(rows: readonly Row[]): Promise<number> {
  const connection = new Connection();
  try {
    for (const row of rows) {
      await connection.write(row); // a rejected await throws here (Section 1.6.4)
    }
    return rows.length;
  } catch (error: unknown) {
    // translate: say what failed and keep the original as the cause (Section 1.7.2)
    throw new Error(`export of ${rows.length} rows failed`, { cause: error });
  } finally {
    connection.close(); // runs after the return and after the throw
  }
}

let busy = false; // a flag a screen could show while an export runs

function exportInBackground(rows: readonly Row[]): Promise<number> {
  busy = true;
  // Promise.prototype.finally: runs on either outcome; the value or the rejection
  // passes through unchanged
  return exportRows(rows).finally(() => {
    busy = false;
  });
}

async function run(label: string, rows: readonly Row[]): Promise<void> {
  try {
    console.log(`${label}: exported ${await exportInBackground(rows)} rows`);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error; // not an Error: pass it on (rethrow)
    console.log(`${label}: ${String(error)} <- ${String(error.cause)}`);
  }
  console.log(`${label}: open connections: ${openConnections}, busy: ${busy}`);
}

async function main(): Promise<void> {
  await run("good", [{ ref: "A-1001", total: 2500 }, { ref: "A-1002", total: 990 }]);
  await run("bad", [{ ref: "A-1003", total: 1200 }, { ref: "A-1004", total: -5 }]);
}

main();
