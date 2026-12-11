// file: examples/3.7/get-caching/routes/static/route.ts
export function GET(): Response {
  return Response.json({ route: "static", greeting: "hello" });
}
