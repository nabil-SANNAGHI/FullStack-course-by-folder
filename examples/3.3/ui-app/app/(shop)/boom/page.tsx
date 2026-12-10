import { headers } from "next/headers";

export default async function BoomPage() {
  await headers();
  throw new Error("boom in the segment");
}
