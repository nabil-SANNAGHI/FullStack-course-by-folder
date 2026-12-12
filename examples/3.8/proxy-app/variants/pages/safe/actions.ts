// file: examples/3.8/proxy-app/variants/pages/safe/actions.ts
"use server";
import { appendFileSync } from "node:fs";
import { cookies } from "next/headers";
import { requireStaff } from "@/src/auth/dal.ts";

export async function wipeAction(): Promise<void> {
  requireStaff((await cookies()).get("session")?.value);
  appendFileSync("action.log", "WIPE-ACTION-RAN\n");
}
