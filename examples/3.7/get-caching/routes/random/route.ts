// file: examples/3.7/get-caching/routes/random/route.ts
export function GET(): Response {
  return Response.json({ route: "random", n: Math.random() });
}
