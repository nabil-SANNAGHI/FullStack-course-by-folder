// file: examples/3.9/meta-app/src/jsonLd.ts
export function jsonLdString(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
