// file: examples/3.7/solutions/ex-classify.mts
export type Read =
  | "constant"
  | "memory-array"
  | "cached-helper"
  | "request-url"
  | "cookies"
  | "clock"
  | "random"
  | "connection";

export type Verdict = {
  mode: "static" | "dynamic";
  deciding: Read | null;
  reason: string;
};

export const HANDLERS: Record<string, readonly Read[]> = {
  "/api/rates": ["constant"],
  "/api/stock": ["memory-array"],
  "/api/stamp": ["clock"],
  "/api/me": ["cached-helper", "cookies"],
};

const DYNAMIC: ReadonlySet<Read> = new Set<Read>([
  "request-url",
  "cookies",
  "clock",
  "random",
  "connection",
]);

export function classify(reads: readonly Read[]): Verdict {
  const deciding = reads.find((read) => DYNAMIC.has(read)) ?? null;
  if (deciding !== null) {
    const reason = `It reads ${deciding}, which exists only per request: dynamic.`;
    return { mode: "dynamic", deciding, reason };
  }
  const reason = reads.includes("memory-array")
    ? "It reads nothing per request, so it is prerendered and its memory-array is frozen."
    : "It reads nothing per request, so it is prerendered at build time.";
  return { mode: "static", deciding: null, reason };
}
