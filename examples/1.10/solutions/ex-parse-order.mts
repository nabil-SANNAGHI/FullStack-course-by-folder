// file: examples/1.10/solutions/ex-parse-order.mts
export type ParsedOrder =
  | { ok: true; total: number; lineCount: number }
  | { ok: false; message: string };

export function parseOrder(text: string): ParsedOrder {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: "text is not valid JSON" };
  }
  if (typeof data !== "object" || data === null) {
    return { ok: false, message: "order must be an object" };
  }
  if (!("total" in data) || typeof data.total !== "number") {
    return { ok: false, message: "total must be a number" };
  }
  if (!("lines" in data) || !Array.isArray(data.lines)) {
    return { ok: false, message: "lines must be an array" };
  }
  return { ok: true, total: data.total / 100, lineCount: data.lines.length };
}
