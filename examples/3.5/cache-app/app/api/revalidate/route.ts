import { revalidateTag } from "next/cache";

export async function GET() {
  revalidateTag("counter", "default");
  return Response.json({ revalidated: true });
}
