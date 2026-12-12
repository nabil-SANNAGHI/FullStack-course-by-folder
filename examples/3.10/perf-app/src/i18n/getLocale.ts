import { cookies, headers } from "next/headers";
import { pickLocale, type Locale } from "./messages";

// Request-time: call it only inside a <Suspense> boundary (Section 3.5.7).
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get("locale")?.value;
  return pickLocale(saved, (await headers()).get("accept-language"));
}
