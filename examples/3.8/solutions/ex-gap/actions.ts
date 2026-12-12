// file: examples/3.8/solutions/ex-gap/actions.ts
// Solution for the second part of "Challenge: find the gap" (Section 3.8.13).
"use server";
import { appendFileSync } from "node:fs";
import { cookies } from "next/headers";
import { requireStaff } from "@/src/auth/dal.ts";

export async function wipeAction(): Promise<void> {
  requireStaff((await cookies()).get("session")?.value);
  appendFileSync("action.log", "WIPE-ACTION-RAN\n");
}
