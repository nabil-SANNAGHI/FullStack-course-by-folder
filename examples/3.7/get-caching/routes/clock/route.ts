// file: examples/3.7/get-caching/routes/clock/route.ts
export function GET(): Response {
  return Response.json({ route: "clock", at: new Date().toISOString() });
}
