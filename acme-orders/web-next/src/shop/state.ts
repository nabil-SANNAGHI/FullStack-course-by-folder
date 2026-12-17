import type { AddToCartState } from "./schema";

// A value, so it lives apart from schema.ts: importing schema.ts would ship Zod to the
// browser (Section 3.10.9).
export const initialAddToCartState: AddToCartState = { status: "idle" };
