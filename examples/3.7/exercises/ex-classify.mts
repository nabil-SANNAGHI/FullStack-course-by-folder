// file: examples/3.7/exercises/ex-classify.mts
// Starter for the exercise "Challenge: static or dynamic" (Section 3.7.13).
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
  deciding: Read | null; // the first read that forces `dynamic`, else null
  reason: string; // one sentence naming the rule from Section 3.7.5
};

// Each GET handler, reduced to what its body reads, in source order.
export const HANDLERS: Record<string, readonly Read[]> = {
  // return Response.json({ currency: "EUR" })
  "/api/rates": ["constant"],
  // return Response.json(PRODUCTS)  (a module-level array)
  "/api/stock": ["memory-array"],
  // return Response.json({ at: new Date().toISOString() })
  "/api/stamp": ["clock"],
  // await getMenu() ("use cache" + cacheLife), then (await cookies()).get("tenant")
  "/api/me": ["cached-helper", "cookies"],
};

// Bug: everything is called static, with no reason.
export function classify(reads: readonly Read[]): Verdict {
  void reads;
  return { mode: "static", deciding: null, reason: "" };
}
