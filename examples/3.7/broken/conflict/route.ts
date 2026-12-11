// file: examples/3.7/broken/conflict/route.ts
export function GET(): Response {
  return Response.json({ route: "also here" });
}
