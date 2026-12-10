import { revalidateTag } from "next/cache";

export async function GET() {
  revalidateTag("counter", { expire: 0 });
  return Response.json({ revalidated: true, profile: "expire 0" });
}
