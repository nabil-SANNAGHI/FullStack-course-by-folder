// file: acme-orders/server/src/store/import-run.mts
// The import command as a function: everything the process would give it is passed in,
// so a test needs no real argv, stdin, stdout or exit code (Section 4.5.12).
// Exit codes: 0 success, 1 bad data or a disk failure, 2 bad command line.
import { createReadStream } from "node:fs";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";
import { parseSupplierOrder } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { openOrderStore } from "./file-store.mts";
import { splitLines } from "./ndjson.mts";

export interface ImportIo {
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly stdin: Readable;
  readonly stdout: { write(text: string): unknown };
  readonly stderr: { write(text: string): unknown };
}

const USAGE = `usage: import-orders [--file rows.ndjson] [--store dir]
  rows come from --file, else standard input; one supplier order per line
  the store is --store, else $ACME_STORE_DIR, else ./acme-data
`;

const OPTIONS = {
  file: { type: "string" },
  store: { type: "string" },
  help: { type: "boolean" },
} as const;

function parseCli(args: readonly string[]) {
  try {
    return { values: parseArgs({ args: [...args], options: OPTIONS }).values };
  } catch (error) {
    return { message: (error as Error).message };
  }
}

// One line becomes one order, or an error that names the line.
function parseLine(text: string, number: number): SupplierOrder {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`line ${number}: not JSON`);
  }
  const parsed = parseSupplierOrder(json);
  if (!parsed.ok) throw new Error(`line ${number}: ${parsed.error.message}`);
  return parsed.value;
}

export async function runImport(io: ImportIo): Promise<0 | 1 | 2> {
  const cli = parseCli(io.args);
  if ("message" in cli) {
    io.stderr.write(`${cli.message}\n${USAGE}`);
    return 2;
  }
  const { values } = cli;
  if (values.help === true) {
    io.stdout.write(USAGE);
    return 0;
  }
  const folder = values.store ?? io.env["ACME_STORE_DIR"] ?? "./acme-data";
  const { file } = values;
  let imported = 0;
  try {
    await using store = await openOrderStore(folder);
    await pipeline(
      // made here, after the store opened, in the call that listens to it
      file === undefined ? io.stdin : createReadStream(file),
      splitLines(),
      async (lines: AsyncIterable<string>) => {
        let number = 0;
        for await (const text of lines) {
          number++;
          if (text.trim() === "") continue;
          await store.put(parseLine(text, number));
          imported++;
        }
      },
    );
    io.stdout.write(`imported ${imported} orders, store holds ${store.size}\n`);
    return 0;
  } catch (error) {
    io.stderr.write(`${(error as Error).message}\nstopped after ${imported} orders\n`);
    return 1;
  }
}
