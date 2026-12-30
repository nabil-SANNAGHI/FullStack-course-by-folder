// file: examples/5.4/exercises/ex-export/export.mts
// Exercise: an NDJSON export that stops with the client and fails closed (Section 5.4.5).
import { Controller, Get } from "@nestjs/common";
import { Readable } from "node:stream";

export interface Row { ref: string }

// The check replaces `open` with its own source of rows (an endless one, a failing one).
export const rows = {
  open: (): Readable => Readable.from([{ ref: "PO-1" }, { ref: "PO-2" }] as Row[]),
};

// 1. GET /export streams the rows as NDJSON, one JSON object and "\n" per row, with
//    content-type application/x-ndjson, and never holds them all in memory.
// 2. When the client aborts, destroy the source: it must not keep producing.
// 3. When the source throws after the first row, the body must fail, not end cleanly.
@Controller()
export class Exports {
  @Get("export") async all(): Promise<string> {
    const lines: string[] = [];
    for await (const row of rows.open() as AsyncIterable<Row>) {
      lines.push(`${JSON.stringify(row)}\n`);
    }
    return lines.join("");
  }
}
