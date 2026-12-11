// file: examples/3.7/get-caching/broken/force-static/route.ts
export const dynamic = "force-static";

export function GET(): Response {
  return Response.json({ route: "force-static" });
}
