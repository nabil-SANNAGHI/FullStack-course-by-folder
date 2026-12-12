// file: examples/3.8/proxy-app/variants/pages/unsafe/actions.ts
// UNSAFE on purpose: no check of its own. It only logs; it deletes nothing.
"use server";
import { appendFileSync } from "node:fs";

export async function wipeAction(): Promise<void> {
  appendFileSync("action.log", "WIPE-ACTION-RAN\n");
}
