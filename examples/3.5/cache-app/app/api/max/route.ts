import { revalidateTag } from "next/cache";

export async function GET() {
  revalidateTag("counter", "max");
  return Response.json({ revalidated: true, profile: "max" });
}
