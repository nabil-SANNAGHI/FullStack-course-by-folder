"use server";

import { updateTag } from "next/cache";

export async function publishCounter(): Promise<void> {
  updateTag("counter");
}
