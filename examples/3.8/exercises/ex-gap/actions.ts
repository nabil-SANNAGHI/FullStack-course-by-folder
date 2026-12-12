// file: examples/3.8/exercises/ex-gap/actions.ts
// Starter for the second part of "Challenge: find the gap" (Section 3.8.13).
// UNSAFE on purpose: no check of its own. Add the secure check of Section 3.8.9.
"use server";
import { appendFileSync } from "node:fs";

export async function wipeAction(): Promise<void> {
  appendFileSync("action.log", "WIPE-ACTION-RAN\n");
}
