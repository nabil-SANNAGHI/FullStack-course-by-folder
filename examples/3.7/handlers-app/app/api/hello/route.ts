// file: examples/3.7/handlers-app/app/api/hello/route.ts
export function GET(): Response {
  return Response.json({ hello: "acme" });
}
