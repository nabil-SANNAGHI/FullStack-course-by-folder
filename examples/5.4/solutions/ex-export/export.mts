// file: examples/5.4/solutions/ex-export/export.mts
// Solution of examples/5.4/exercises/ex-export/export.mts.
import { Controller, Get, StreamableFile } from "@nestjs/common";
import { Readable } from "node:stream";

export interface Row { ref: string }

export const rows = {
  open: (): Readable => Readable.from([{ ref: "PO-1" }, { ref: "PO-2" }] as Row[]),
};

async function* lines(source: AsyncIterable<Row>): AsyncGenerator<string> {
  for await (const row of source) yield `${JSON.stringify(row)}\n`;
}

@Controller()
export class Exports {
  @Get("export") all(): StreamableFile {
    const stream = Readable.from(lines(rows.open() as AsyncIterable<Row>));
    return new StreamableFile(stream, { type: "application/x-ndjson" });
  }
}
